// Automatic fish cut-out, done in the browser (nothing is sent anywhere until the owner presses Use).
// Works on photos with a plain background (white, black, blue or green studio sheet). It finds the background colour at the
// picture's edge, removes what is connected to it, keeps the biggest shape (the fish), fills holes and softens the edge.
export type CutResult = { ok: true; blob: Blob; url: string; w: number; h: number; coverage: number; area: number; orig: HTMLCanvasElement; cut: HTMLCanvasElement } | { ok: false; reason: string };

export async function autoCutout(file: File | Blob, strength = 50, keepDark = false): Promise<CutResult> {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { return { ok: false, reason: "This browser cannot read that picture." }; }
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const W = Math.max(8, Math.round(bmp.width * k)), H = Math.max(8, Math.round(bmp.height * k));
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(bmp, 0, 0, W, H);
  const img = g.getImageData(0, 0, W, H), d = img.data;
  // 1. background colour = median of the outer ring
  const ring: number[][] = [], t = Math.max(2, Math.round(Math.min(W, H) * 0.02));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < t || y < t || x >= W - t || y >= H - t) { const i = (y * W + x) * 4; ring.push([d[i], d[i + 1], d[i + 2]]); }
  const stats = (px: number[][]) => {
    const m = [0, 1, 2].map((ch) => { const a = px.map((p) => p[ch]).sort((u, v) => u - v); return a[a.length >> 1]; });
    let dv = 0; for (const p of px) dv += Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]);
    return { m, dv: dv / px.length };
  };
  const first = stats(ring); let med = first.m, dev = first.dv;
  const dist = (i: number) => Math.hypot(d[i] - med[0], d[i + 1] - med[1], d[i + 2] - med[2]);
  if (dev > 45) return { ok: false, reason: "The background is not plain enough. Use a photo against one plain colour, or ask us to make the cut-out." };
  const bg = new Uint8Array(W * H), stack: number[] = [];
  // 2. flood from the seeds through pixels close to the background colour
  const removeBg = (seeds: number[]) => {
    const tol = 18 + strength * 0.9 + dev * 1.2; // strength 0..100
    const push = (p: number) => { if (!bg[p] && dist(p * 4) < tol) { bg[p] = 1; stack.push(p); } };
    for (const p of seeds) push(p);
    while (stack.length) { const p = stack.pop()!, x = p % W, y = (p / W) | 0; if (x > 0) push(p - 1); if (x < W - 1) push(p + 1); if (y > 0) push(p - W); if (y < H - 1) push(p + W); }
  // 2b. background trapped between legs, feelers or several animals: it is not connected to the edge, so also remove every
  // sizeable patch that is clearly the background colour (stricter limit, so the animal itself is safe), then eat the 1px halo.
    const tight = tol * 0.5, minPocket = Math.max(40, Math.round(W * H * 0.0001)), big = Math.max(400, Math.round(W * H * 0.004)), seen = new Uint8Array(W * H);
    // keepDark: the animal has black parts of its own (a black flank, say); only background joined to the edge is removed
    for (let s = 0; s < W * H && !keepDark; s++) {
      if (bg[s] || seen[s] || dist(s * 4) >= tight) continue;
      const comp: number[] = []; stack.push(s); seen[s] = 1;
      while (stack.length) { const p = stack.pop()!; comp.push(p); const x = p % W, y = (p / W) | 0;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) if (q >= 0 && !bg[q] && !seen[q] && dist(q * 4) < tight) { seen[q] = 1; stack.push(q); } }
      // a patch is background if it is large, or if it sits right next to the open background (only a thin feeler between);
      // a dark spot sitting inside the animal's body is surrounded by body, so it stays
      let open = comp.length >= big;
      if (!open && comp.length >= minPocket) for (const p of comp) { const x = p % W, y = (p / W) | 0;
        for (let r = 2; r <= 5 && !open; r++) if ((x >= r && bg[p - r]) || (x + r < W && bg[p + r]) || (y >= r && bg[p - r * W]) || (y + r < H && bg[p + r * W])) open = true;
        if (open) break; }
      if (open) for (const p of comp) bg[p] = 1;
    }
    const halo: number[] = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; if (bg[p]) continue; if ((bg[p - 1] || bg[p + 1] || bg[p - W] || bg[p + W]) && dist(p * 4) < tol * 1.25) halo.push(p); }
    for (const p of halo) bg[p] = 1;
  };
  const edge: number[] = [];
  for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
  removeBg(edge);
  // 2c. Some pictures have a plain frame around a different plain colour (a pale border round a black photo, say). When what
  // is left is still enclosed by one plain colour of its own along its outline, remove that colour too (up to twice).
  for (let pass = 0; pass < 2; pass++) {
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    for (let p = 0; p < W * H; p++) if (!bg[p]) { const x = p % W, y = (p / W) | 0; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    if (bx1 - bx0 < W * 0.2 || by1 - by0 < H * 0.2) break;
    const tt = Math.max(2, Math.round(Math.min(bx1 - bx0, by1 - by0) * 0.02)), seeds: number[] = [], px: number[][] = [];
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { const p = y * W + x; if (bg[p]) continue; if (x < bx0 + tt || x > bx1 - tt || y < by0 + tt || y > by1 - tt) { seeds.push(p); px.push([d[p * 4], d[p * 4 + 1], d[p * 4 + 2]]); } }
    // a real enclosing frame fills most of the outline band; a fish only touches it at a few points
    const band = 2 * tt * ((bx1 - bx0 + 1) + (by1 - by0 + 1)) - 4 * tt * tt;
    if (px.length < 40 || px.length < band * 0.6) break;
    const st = stats(px);
    if (st.dv > 22 || Math.hypot(st.m[0] - med[0], st.m[1] - med[1], st.m[2] - med[2]) < 40) break;
    med = st.m; dev = st.dv; removeBg(seeds);
  }
  // 3. biggest connected foreground shape (holes stay filled because only edge-connected background is removed)
  const lab = new Int32Array(W * H); let best = 0, bestN = 0, n = 0;
  for (let s = 0; s < W * H; s++) {
    if (bg[s] || lab[s]) continue; n++; let cnt = 0; stack.push(s); lab[s] = n;
    while (stack.length) { const p = stack.pop()!; cnt++; const x = p % W, y = (p / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = yy * W + xx; if (!bg[q] && !lab[q]) { lab[q] = n; stack.push(q); } } }
    if (cnt > bestN) { bestN = cnt; best = n; }
  }
  const cov = bestN / (W * H);
  if (!best || cov < 0.02) return { ok: false, reason: "No fish found. Try a stronger setting or a plainer background." };
  if (cov > 0.85) return { ok: false, reason: "The whole picture was kept. Try a higher setting or a plainer background." };
  // 4. alpha with a soft 1px edge, bounding box
  const a = new Float32Array(W * H); let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let p = 0; p < W * H; p++) if (lab[p] === best) { a[p] = 1; const x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const soft = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += a[(y + dy) * W + x + dx]; soft[y * W + x] = s / 9; }
  for (let p = 0; p < W * H; p++) { const v = soft[p]; d[p * 4 + 3] = a[p] ? 255 : Math.round(Math.max(0, v - 0.1) * 255 * 0.9); if (!a[p] && v < 0.15) d[p * 4 + 3] = 0; }
  const full = document.createElement("canvas"); full.width = W; full.height = H; full.getContext("2d")!.drawImage(c, 0, 0); // untouched colours, for the Restore brush
  g.putImageData(img, 0, 0);
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04) + 2;
  const sx = Math.max(0, x0 - pad), sy = Math.max(0, y0 - pad), sw = Math.min(W, x1 + pad) - sx, sh = Math.min(H, y1 + pad) - sy;
  const out = document.createElement("canvas"); out.width = sw; out.height = sh; out.getContext("2d")!.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
  const orig = document.createElement("canvas"); orig.width = sw; orig.height = sh; orig.getContext("2d")!.drawImage(full, sx, sy, sw, sh, 0, 0, sw, sh);
  const blob: Blob | null = await new Promise((r) => out.toBlob(r, "image/webp", 0.9));
  if (!blob || blob.type !== "image/webp") return { ok: false, reason: "This browser cannot save transparent pictures." };
  return { ok: true, blob, url: URL.createObjectURL(blob), w: sw, h: sh, coverage: cov, area: bestN, orig, cut: out };
}

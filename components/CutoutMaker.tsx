"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { autoCutout, type CutResult } from "@/lib/cutout";
import { setCutout } from "@/app/admin/actions";

type Ok = Extract<CutResult, { ok: true }>;
type Variant = { id: "auto" | "dark"; label: string; r: Ok };

/** Swimming picture of one fish. Pick a photo: the fish is cut out in the browser (both with and without its dark parts, the better one is chosen),
 *  then the owner can paint over anything that is wrong (Erase / Restore) and press Use. */
export default function CutoutMaker({ slug, current, bg, photo }: { slug: string; current?: string | null; bg: string; photo?: string | null }) {
  const router = useRouter(), file = useRef<File | null>(null);
  const work = useRef<HTMLCanvasElement>(null), ghost = useRef<HTMLCanvasElement>(null), ring = useRef<HTMLSpanElement>(null);
  const view = useRef<HTMLDivElement>(null), pan = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);
  const undo = useRef<ImageData[]>([]), last = useRef<{ x: number; y: number } | null>(null);
  const [vars, setVars] = useState<Variant[]>([]), [pick, setPick] = useState<"auto" | "dark">("auto");
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [left, setLeft] = useState(false), [strength, setStrength] = useState(50);
  const [mode, setMode] = useState<"erase" | "restore" | "move">("erase"), [zoom, setZoom] = useState(1), [size, setSize] = useState(28), [edited, setEdited] = useState(false), [steps, setSteps] = useState(0);
  const cur = vars.find((v) => v.id === pick) ?? vars[0];

  // draw the chosen variant on the editing canvases
  useEffect(() => {
    if (!cur || !work.current || !ghost.current) return;
    const { cut, orig } = cur.r;
    for (const c of [work.current, ghost.current]) { c.width = cut.width; c.height = cut.height; }
    work.current.getContext("2d")!.drawImage(cut, 0, 0);
    ghost.current.getContext("2d")!.drawImage(orig, 0, 0);
    undo.current = []; setSteps(0); setEdited(false); setZoom(1);
  }, [cur]);
  function zoomTo(z: number) {
    const v = view.current; z = Math.min(8, Math.max(1, z));
    if (!v) return setZoom(z);
    const fx = (v.scrollLeft + v.clientWidth / 2) / v.scrollWidth, fy = (v.scrollTop + v.clientHeight / 2) / v.scrollHeight;
    setZoom(z);
    requestAnimationFrame(() => { v.scrollLeft = fx * v.scrollWidth - v.clientWidth / 2; v.scrollTop = fy * v.scrollHeight - v.clientHeight / 2; });
  }

  async function run(f: File, s: number) {
    setBusy(true); setMsg("Cutting out the fish…");
    const [a, d] = await Promise.all([autoCutout(f, s, false), autoCutout(f, s, true)]);
    if (!a.ok && !d.ok) { setVars([]); setMsg((a as { reason?: string }).reason ?? ""); setBusy(false); return; }
    const list: Variant[] = [];
    if (a.ok) list.push({ id: "auto", label: "Standard", r: a });
    if (d.ok) list.push({ id: "dark", label: "Keeps dark parts", r: d });
    // the fish may have black parts of its own that the standard cut treats as background: when keeping them adds a lot, prefer that
    const differ = a.ok && d.ok && d.area > a.area * 1.1;
    const chosen: "auto" | "dark" = !a.ok ? "dark" : differ ? "dark" : "auto";
    setVars(differ || !a.ok ? list : list.filter((v) => v.id === "auto"));
    setPick(chosen);
    setMsg(differ ? "Two cut-outs were made. The one that keeps the dark parts is selected. Tap the other to compare." : "Check the picture. Paint over anything that is wrong.");
    setBusy(false);
  }
  async function again() {
    if (!photo) return;
    setBusy(true); setMsg("Reading the product photo…");
    try { const b = await (await fetch(photo)).blob(); const f = new File([b], "photo", { type: b.type || "image/jpeg" }); file.current = f; await run(f, strength); }
    catch { setMsg("Could not read that photo here. Choose the photo file instead."); setBusy(false); }
  }

  // ---- brush ----
  function pos(e: React.PointerEvent) {
    const c = work.current!, r = c.getBoundingClientRect(), k = c.width / r.width;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, k, rx: e.clientX - r.left, ry: e.clientY - r.top };
  }
  function stamp(x: number, y: number, rad: number) {
    const c = work.current!, g = c.getContext("2d")!;
    if (mode === "erase") {
      const gr = g.createRadialGradient(x, y, rad * 0.6, x, y, rad); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.restore();
    } else {
      const d = Math.ceil(rad * 2), t = document.createElement("canvas"); t.width = d; t.height = d; const tg = t.getContext("2d")!;
      tg.drawImage(cur!.r.orig, x - rad, y - rad, d, d, 0, 0, d, d);
      const gr = tg.createRadialGradient(rad, rad, rad * 0.6, rad, rad, rad); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      tg.globalCompositeOperation = "destination-in"; tg.fillStyle = gr; tg.fillRect(0, 0, d, d);
      g.drawImage(t, x - rad, y - rad);
    }
  }
  function stroke(x: number, y: number, rad: number) {
    const p = last.current; if (!p) { stamp(x, y, rad); } else {
      const dist = Math.hypot(x - p.x, y - p.y), n = Math.max(1, Math.ceil(dist / (rad * 0.3)));
      for (let i = 1; i <= n; i++) stamp(p.x + ((x - p.x) * i) / n, p.y + ((y - p.y) * i) / n, rad);
    }
    last.current = { x, y };
  }
  const radius = (k: number) => (size / 2) * k;
  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!cur || busy) return;
    if (mode === "move") { const v = view.current!; pan.current = { x: e.clientX, y: e.clientY, sl: v.scrollLeft, st: v.scrollTop }; e.currentTarget.setPointerCapture(e.pointerId); return; }
    e.currentTarget.setPointerCapture(e.pointerId);
    const c = work.current!; undo.current.push(c.getContext("2d")!.getImageData(0, 0, c.width, c.height)); if (undo.current.length > 12) undo.current.shift();
    setSteps(undo.current.length); setEdited(true);
    const p = pos(e); last.current = null; stroke(p.x, p.y, radius(p.k));
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode === "move") { const q = pan.current, v = view.current; if (q && v && e.buttons) { v.scrollLeft = q.sl - (e.clientX - q.x); v.scrollTop = q.st - (e.clientY - q.y); } return; }
    const p = pos(e);
    if (ring.current) { ring.current.style.transform = `translate(${p.rx - size / 2}px,${p.ry - size / 2}px)`; ring.current.style.opacity = "1"; }
    if (e.buttons && last.current) stroke(p.x, p.y, radius(p.k));
  }
  const up = () => { last.current = null; pan.current = null; };
  function undoStep() {
    const s = undo.current.pop(); if (!s || !work.current) return;
    work.current.getContext("2d")!.putImageData(s, 0, 0); setSteps(undo.current.length); if (!undo.current.length) setEdited(false);
  }
  function reset() {
    if (!cur || !work.current) return;
    const g = work.current.getContext("2d")!; g.clearRect(0, 0, work.current.width, work.current.height); g.drawImage(cur.r.cut, 0, 0); undo.current = []; setSteps(0); setEdited(false);
  }

  async function use() {
    const c = work.current; if (!c) return;
    setBusy(true); setMsg("Saving…");
    try {
      const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/webp", 0.9));
      if (!blob || blob.type !== "image/webp") throw new Error("webp");
      const name = `cut-${slug}-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}.webp`;
      const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
      if (error) throw error;
      const r = await setCutout(slug, name, left);
      if (!r.ok) throw new Error(r.error);
      setMsg("Saved. The fish now swims in the aquarium (live within a minute)."); setVars([]); router.refresh();
    } catch { setMsg("Could not save. Please try again."); }
    setBusy(false);
  }
  async function remove() { setBusy(true); const r = await setCutout(slug, "", false); setMsg(r.ok ? "Removed." : r.error ?? "Could not remove"); setBusy(false); router.refresh(); }

  const tank = { background: `#0f3d2e url(${bg}) center/cover` };
  return (
    <div className="cutmk">
      <p className="adm-muted" style={{ margin: "6px 0" }}><b>Swimming picture (auto cut-out)</b>. Choose a photo with a plain background. Only the fish is kept, and you can touch it up before saving.</p>
      {current && <p style={{ margin: "4px 0" }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={current} alt="Current cut-out" style={{ height: 56, ...tank, borderRadius: 8 }} /> <button type="button" className="danger sm" disabled={busy} onClick={remove}>Remove cut-out</button></p>}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "8px 0" }}>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label={`Photo to cut out for ${slug}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) { file.current = f; run(f, strength); } }} style={{ maxWidth: "100%" }} />
        {photo && <><span className="adm-muted">or</span><button type="button" disabled={busy} onClick={again} style={{ width: "auto", whiteSpace: "nowrap", flex: "0 0 auto" }}>Use this product&apos;s photo</button></>}
      </div>

      {vars.length > 0 && cur && (
        <div className="cm-ed">
          {vars.length > 1 && (
            <div className="cm-vars" role="radiogroup" aria-label="Cut-out version">
              {vars.map((v) => (
                <button key={v.id} type="button" role="radio" aria-checked={pick === v.id} className={pick === v.id ? "on" : ""} disabled={busy} onClick={() => setPick(v.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span style={tank}><img src={v.r.url} alt="" /></span>{v.label}
                </button>
              ))}
            </div>
          )}
          <div className="cm-bar">
            <div className="cm-seg" role="radiogroup" aria-label="Brush">
              <button type="button" role="radio" aria-checked={mode === "erase"} className={mode === "erase" ? "on" : ""} onClick={() => setMode("erase")}>Erase</button>
              <button type="button" role="radio" aria-checked={mode === "restore"} className={mode === "restore" ? "on" : ""} onClick={() => setMode("restore")}>Restore</button>
              <button type="button" role="radio" aria-checked={mode === "move"} className={mode === "move" ? "on" : ""} onClick={() => setMode("move")}>Move</button>
            </div>
            <label className="cm-size">Brush<input type="range" min={4} max={80} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
            <button type="button" className="sm" disabled={!steps || busy} onClick={undoStep}>Undo</button>
            <button type="button" className="sm" disabled={!edited || busy} onClick={reset}>Reset</button>
          </div>
          <div className="cm-zoom"><button type="button" className="sm" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => zoomTo(zoom / 1.5)}>−</button><input type="range" aria-label="Zoom" min={1} max={8} step={0.1} value={zoom} onChange={(e) => zoomTo(+e.target.value)} /><button type="button" className="sm" aria-label="Zoom in" disabled={zoom >= 8} onClick={() => zoomTo(zoom * 1.5)}>+</button><span>{Math.round(zoom * 100)}%</span></div>
          <div className="cm-view" ref={view} data-move={mode === "move"}>
          <div className="cm-stage" style={{ ...tank, width: `${zoom * 100}%` }} onPointerLeave={() => { if (ring.current) ring.current.style.opacity = "0"; }}>
            <canvas ref={ghost} className="cm-ghost" data-on={mode === "restore"} aria-hidden="true" />
            <canvas ref={work} className="cm-work" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Cut-out. Drag to erase or restore." />
            <span ref={ring} className="cm-ring" style={{ width: size, height: size, display: mode === "move" ? "none" : undefined }} />
          </div></div>
          <p className="adm-muted cm-hint">{mode === "move" ? "Drag to move around the picture. Use + to zoom in for small areas." : mode === "erase" ? "Drag over anything that should not be there. Zoom in with + for small areas, and use a small brush." : "Drag over a part of the fish that went missing. The faint picture shows what was removed."}</p>
          <details className="cm-more"><summary>Edge settings</summary>
            <label style={{ display: "block", marginTop: 6 }}>Strength {strength}<input type="range" min={10} max={100} value={strength} disabled={busy} onChange={(e) => setStrength(+e.target.value)} onPointerUp={() => file.current && run(file.current, strength)} onKeyUp={() => file.current && run(file.current, strength)} /></label>
            <small className="adm-muted">Changing the strength cuts the fish out again, and your painting is lost.</small>
          </details>
          <div className="cm-foot">
            <label className="inl"><input type="checkbox" checked={left} onChange={(e) => setLeft(e.target.checked)} />This fish faces left</label>
            <button type="button" disabled={busy} onClick={use}>Use this cut-out</button>
          </div>
        </div>
      )}
      <small role="status" className="adm-muted" style={{ display: "block" }}>{msg}</small>
    </div>
  );
}

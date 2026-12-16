"use client";
import { useEffect, useRef, useState } from "react";
import FishArt from "./FishArt";
import Backdrop from "./Backdrop";
import { slugify, type Product } from "@/lib/data";
import type { Photo } from "@/lib/photos";

const N = 30; // body strips used to bend photo fish
const W = 1200;
const SWIM = ["guppy", "platy", "sword", "cichlid", "danio", "betta", "angel"];
const kind = (p: Product) => (SWIM.includes(p.art.t) ? "swim" : p.art.t === "shrimp" || p.art.t === "cray" ? "floor" : "still");

const isFloater = (p: Product) => /poppy lily|water cabbage|water lettuce|frogbit/i.test(p.name); // floating plants sit at the water surface, roots hanging
const isPlant = (p: Product) => p.art.t === "plant" && !!p.img;
const sizeOf = (p: Product, i: number, single: boolean, z = 1) => (kind(p) === "floor" ? Math.min(z, 1.35) : isPlant(p) ? Math.min(z, 1.25) : z) * (() => { const k = kind(p); if (isPlant(p)) return single ? 360 : 190 + (i % 3) * 25; return single ? (k === "swim" ? 460 : k === "floor" ? 420 : 300) : (k === "swim" ? 152 + (i % 3) * 24 : k === "floor" ? 175 : 120); })();

// A flat, glow-lit aquarium. `items` are the products shown; the selected one is drawn large.
const BN = 6;
export default function Tank({ items: itemsAll, selectedName, single, onPick, photos, bg }: { items: Product[]; selectedName: string; single: boolean; onPick: (p: Product) => void; photos: Record<string, Photo>; bg?: string | null }) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => { const m = window.matchMedia("(max-width: 760px)"); const f = () => setNarrow(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  const items = narrow && !single ? (() => { const anySwim = itemsAll.some((q) => kind(q) === "swim"); let ns = 0, nf = 0; return itemsAll.filter((q) => { if (kind(q) === "swim") return ns++ < 10; return nf++ < (anySwim ? 1 : 3); }); })() : itemsAll;
  const nSwim = items.filter((q) => kind(q) === "swim").length, dens = single ? 1 : nSwim > (narrow ? 7 : 16) ? Math.max(.78, Math.sqrt((narrow ? 7 : 16) / nSwim)) : 1; // many fish: draw each a bit smaller so all fit
  const H = narrow ? 900 : 520, FLOOR = H - 92, Z = (narrow ? (single ? 1.45 : 2.4) : 1) * dens;
  const flakeRefs = useRef<SVGCircleElement[]>([]);
  const feedRef = useRef<((x: number, y: number) => void) | null>(null);
  const [hint, setHint] = useState(true);
  const refs = useRef<Record<string, SVGGElement>>({});
  const strips = useRef<Record<string, SVGGElement[]>>({});
  const legs = useRef<Record<string, SVGGElement[]>>({});
  const key = items.map((p) => p.name).join("|") + (single ? "#1" : "#0") + H;

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st: any[] = items.map((p, i) => {
      const k = kind(p), size = sizeOf(p, i, single, Z);
      const w = size, h = size / 2;
      const x = single ? (W - w) / 2 : 14 + ((i * .618034) % 1) * (W - w - 28); // golden-ratio spread so fish start all over the tank
      const fl0 = H - 92, cm = single ? fl0 * .47 : fl0 * (.14 + ((i * .381966) % 1) * .68), y = k === "swim" ? cm - h / 2 : k === "floor" ? FLOOR - h * .75 : isPlant(p) ? (isFloater(p) ? 16 : FLOOR + h * .4 - h) : FLOOR - h * .85;
      return { p, k, w, h, x, y, tx: x, ty: y, vx: 0, vy: 0, dir: (i % 2 ? 1 : -1), fed: -1, fx: 0, fy: 0, ph: i * 1.7, wait: 0, mode: "wander", pitch: 0, bite: 0, face: (i % 2 ? 1 : -1), turn: 0, bs: 1, pace: 1, gl: true, gt: 1 + Math.random() * 2, sm: "pause", st: 1 + Math.random() * 2, cy: 0, cyT: 0, by: y, dirT: (i % 2 ? 1 : -1) };
    });
    const NF = 9; const food = { id: 0, t: 8, x: 600, y: 0, alive: false, age: 0, fl: Array.from({ length: NF }, () => ({ dx: 0, dy: 0, on: false })) };
    const dropFood = (px: number, py: number) => {
      food.alive = true; food.id++; food.age = 0; food.x = Math.max(60, Math.min(W - 60, px)); food.y = Math.max(40, Math.min(FLOOR - 20, py)) - 6;
      food.fl.forEach((f) => { f.dx = (Math.random() - .5) * 70; f.dy = (Math.random() - .5) * 36; f.on = true; });
      const sw = st.filter((q) => q.k === "swim").sort((a, b) => Math.hypot(a.x + a.w / 2 - food.x, a.y - food.y) - Math.hypot(b.x + b.w / 2 - food.x, b.y - food.y));
      sw.forEach((q, i) => { if (i < 4 || Math.random() < .12) { q.mode = "feed"; q.fx = (Math.random() - .5) * 150; q.fy = (Math.random() - .5) * 50; q.wait = 99; } });
    };
    feedRef.current = dropFood;
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!reduce) {
        food.t -= dt;
        if (food.alive) {
          food.age += dt; food.y += 18 * dt;
          const sw = st.filter((q) => q.k === "swim");
          let left = 0;
          food.fl.forEach((f, i) => {
            const c = flakeRefs.current[i]; if (!c) return;
            const fx = food.x + f.dx + Math.sin(food.age * 1.6 + i) * 8, fy = food.y + f.dy;
            if (f.on) {
              if (fy > FLOOR + 6) f.on = false;
              else if (sw.some((q) => Math.hypot(q.x + q.w * (q.face >= 0 ? .85 : .15) - fx, q.y + q.h * .5 - fy) < 28)) f.on = false;
            }
            if (f.on) left++;
            c.setAttribute("cx", fx.toFixed(1)); c.setAttribute("cy", fy.toFixed(1)); c.setAttribute("opacity", "0");
          });
          if (left === 0 || food.age > 12) { food.alive = false; flakeRefs.current.forEach((c) => c && c.setAttribute("opacity", "0")); }
        }
      }
      st.forEach((s) => {
        const g = refs.current[s.p.name];
        if (!g) return;
        s.ph += dt;
        if (s.k === "swim" && !reduce) {
          s.wait -= dt;
          const cmin = FLOOR * (single ? .42 : .14), cmax = FLOOR * (single ? .56 : .84), topM = Math.max(4, cmin - s.h / 2), botM = cmax - s.h / 2;
          const foragers = st.filter((q) => q.k === "swim" && q.mode === "forage").length;
          const pickX = () => { // far from the current spot so fish cross the whole tank, edge to edge
            const lo = 14, hi = W - s.w - 14; let x = lo + Math.random() * (hi - lo);
            for (let t = 0; t < 6 && Math.abs(x - s.x) < (hi - lo) * .3; t++) x = lo + Math.random() * (hi - lo);
            return x;
          };
          const slopeY = (x: number, y0: number, lo: number, hi: number) => { const lim = Math.abs(x - s.x) * .12 + 28; return Math.max(Math.max(lo, y0 - lim), Math.min(Math.min(hi, y0 + lim), lo + Math.random() * (hi - lo))); };
          if (!food.alive && s.mode === "feed") { s.mode = "wander"; s.wait = 0; }
          if (s.mode === "feed") {
            s.tx = Math.max(14, Math.min(W - s.w - 14, food.x + s.fx - s.w * (s.face >= 0 ? .85 : .15))); s.ty = Math.max(topM, Math.min(FLOOR - s.h * .5, food.y + s.fy - s.h * .5));
          } else if (s.wait <= 0 || (s.mode === "sip" && s.wait <= 0)) {
            if (foragers < 2 && s.mode !== "forage" && Math.random() < .25) {
              s.mode = "forage"; s.tx = pickX(); s.ty = FLOOR + 6 - s.w * .31 - s.h * .7; s.wait = 6 + Math.random() * 4; s.dirT = s.tx > s.x ? 1 : -1;
            } else {
              s.mode = "wander"; const x = pickX();
              // spread: of a few candidate heights choose the one farthest from the other fish
              let bestY = s.y, bs = -1;
              for (let t = 0; t < 10; t++) { const y = slopeY(x, s.y, topM, botM); let md = 1e9; st.forEach((q) => { if (q !== s && q.k === "swim") md = Math.min(md, Math.hypot((q.tx - x) / 1.8, q.ty - y)); }); if (md > bs) { bs = md; bestY = y; } }
              s.tx = x; s.ty = bestY; s.wait = (5 + Math.random() * 5) * (nSwim > 10 ? .55 : 1); s.dirT = x > s.x ? 1 : -1;
              
            }
          }
          // real fish glide, then hang almost still, then glide again
          s.gt -= dt; if (s.gt <= 0) { s.gl = true; s.gt = s.gl ? 1.6 + Math.random() * 2.2 : 1.2 + Math.random() * 2.6; }
          s.pace += (1 - s.pace) * Math.min(1, dt * 1.8);
          if (s.mode === "feed") s.dirT = s.tx > s.x ? 1 : s.tx < s.x ? -1 : s.dirT;
          const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy) || 1;
          const arrived = d < 12;
          const sp = (s.mode === "feed" ? 58 : s.mode === "forage" ? 26 : single ? 40 : 24 + (s.w % 22)) * (Z > 1 ? 1.3 : 1);
          let wx = arrived ? 0 : (dx / d) * sp, wy = arrived ? 0 : Math.max(-.2, Math.min(.2, dy / (Math.abs(dx) + 80))) * sp;
          if (!single) st.forEach((q) => { if (q !== s && q.k === "swim") { const ox = (s.x + s.w / 2) - (q.x + q.w / 2), oy = (s.y + s.h / 2) - (q.y + q.h / 2); if (Math.abs(ox) < (s.w + q.w) * .45 && Math.abs(oy) < (s.h + q.h) * .55) { wy += (oy >= 0 ? 1 : -1) * 16; wx += (ox >= 0 ? 1 : -1) * 8; } } });
          s.post = Math.max(0, (s.post || 0) - dt); const base = .07 + .93 * s.pace, slow = base + (1 - base) * Math.min(1, s.post / 1.2); wx = wx * slow + Math.sin(s.ph * .7 + s.w) * 3 * (1 - s.pace); wy = wy * slow + Math.cos(s.ph * .9 + s.w) * 4 * (1 - s.pace);
          { const rev = (wx > 4 && s.vx < 0) || (wx < -4 && s.vx > 0); const kx = Math.min(1, dt * (rev ? 3.5 : 1.1)); s.vx += (wx - s.vx) * kx; s.vy += (wy - s.vy) * Math.min(1, dt * 1.1); s.x += s.vx * dt; s.y += s.vy * dt; }
          s.x = Math.max(8, Math.min(W - s.w - 8, s.x)); s.y = s.mode === "forage" ? Math.max(topM - 14, Math.min(FLOOR + 10 - s.h * .5, s.y)) : Math.max(topM - 20, Math.min(botM + 20, s.y));
          // turn: the body squeezes smoothly through a narrow side-on view and widens again facing the other way (like the first aquarium), while the fish keeps swimming
          if (Math.abs(dx) > 40) s.face = s.dirT >= 0 ? 1 : -1; { const f0 = s.fd ?? s.face, df = s.face - f0, stp = Math.min(Math.abs(df), Math.max(2.2, 7 * Math.abs(df)) * dt); s.fd = f0 + Math.sign(df) * stp; } s.turn = 0; s.tp = 0;

          const hv = Math.abs(s.vx) + 6;
          let want = Math.max(-7, Math.min(7, Math.atan2(s.vy, hv) * 57.3 * .5));
          want += Math.sin(s.ph * .8 + s.w) * 5 * (1 - s.pace);
          if (arrived && s.mode === "sip") want = -26 + Math.sin(s.ph * 3) * 5;
          if (arrived && s.mode === "forage") want = 22 + Math.sin(s.ph * 2.2) * 4;
          if (arrived && s.mode === "feed") want = 8 + Math.sin(s.ph * 7) * 4;
          s.pitch += (want - s.pitch) * Math.min(1, dt * 1.6);
          s.tp = s.turn > 0 ? s.bs * 6 * Math.pow(Math.sin(Math.PI * Math.min(1, s.turn)), 2) : 0;
          s.mv = (s.mv ?? 1) + ((.3 + .7 * s.pace) - (s.mv ?? 1)) * Math.min(1, dt * 3);
        } else if (s.k === "floor" && !reduce) {
          s.st -= dt;
          if (s.st <= 0) {
            const r = Math.random();
            if (s.sm === "climb") { s.sm = "pause"; s.st = 1.5 + Math.random() * 2.5; s.cyT = 0; }
            else if (r < .5) { s.sm = "walk"; s.tx = 60 + Math.random() * (W - s.w - 120); s.st = 3 + Math.random() * 4; s.cyT = 0; }
            else if (r < .72) { s.sm = "climb"; s.tx = Math.max(60, Math.min(W - s.w - 60, s.x + (Math.random() - .5) * 200)); s.st = 4 + Math.random() * 3; s.cyT = 50 + Math.random() * 70; }
            else { s.sm = "pause"; s.st = 1.2 + Math.random() * 2.6; }
          }
          const dxs = s.tx - s.x;
          if (s.sm !== "pause" && Math.abs(dxs) > 4) { s.x += Math.sign(dxs) * (s.sm === "climb" ? 12 : 20) * dt; s.dir = dxs > 0 ? 1 : -1; }
          const dcy = s.cyT - s.cy; s.cy += Math.sign(dcy) * Math.min(Math.abs(dcy), 16 * dt);
          s.y = s.by - s.cy;
          const climbing = Math.abs(dcy) > 3 ? Math.sign(dcy) : 0;
          s.pitch += ((climbing > 0 ? -42 : climbing < 0 ? 28 : (s.sm === "pause" ? Math.sin(s.ph * 1.3) * 4 : Math.sin(s.ph * 5) * 1.5)) - s.pitch) * Math.min(1, dt * 2);
          s.mv = s.sm === "pause" ? .12 : .5;
        }
        const sg = strips.current[s.p.name];
        if (sg && !reduce) {
          const left = !!photos[slugify(s.p.name)]?.left, moving = s.mv ?? (s.k === "swim" ? 1 : .5);
          const swp = s.w / N, cs: number[] = [], pre: number[] = [0];
          for (let k = 0; k < N; k++) { const uu = (k + .5) / N, tk = left ? uu : 1 - uu, th = Math.PI * Math.max(0, Math.min(1, (s.turn - .3 * tk) / .66)); let c = Math.cos(th); if (Math.abs(c) < .12) c = c < 0 ? -.12 : .12; cs.push(s.turn > 0 ? c : 1); pre.push(pre[k] + cs[k] * swp); }
          const X0 = s.w / 2 - pre[N] / 2;
          for (let k = 0; k < N; k++) {
            if (!sg[k]) continue;
            const u = (k + .5) / N, t = left ? u : 1 - u; // t: 0 at the head, 1 at the tail tip
            const a = s.h * moving * (.006 + .07 * t * t), wv = s.ph * 6.2 - t * 5.4;
            const bend = s.turn > 0 ? Math.pow(Math.sin(Math.PI * Math.min(1, s.turn)), 2) : 0, tt = Math.pow(t, 1.5);
            const bx = 0, by = bend * s.h * .09 * tt * s.bs;
            const cxk = (k + .5) * swp, nx = X0 + pre[k] + cs[k] * swp / 2;
            sg[k].setAttribute("transform", `translate(${(a * .35 * Math.sin(wv + 1.3) + bx + nx - cxk).toFixed(2)} ${(a * Math.sin(wv) + by).toFixed(2)}) translate(${cxk.toFixed(1)} 0) scale(${cs[k].toFixed(3)} 1) translate(${(-cxk).toFixed(1)} 0)`);
          }
        }
        const lg = legs.current[s.p.name];
        if (lg && !reduce) { const amp = s.sm === "pause" ? .25 : 1; for (let k = 0; k < lg.length; k++) { if (!lg[k]) continue; const ph2 = s.ph * 11 + k * .42; { const py = s.w * .26; lg[k].setAttribute("transform", `translate(${(Math.sin(ph2 + 1.2) * s.w * .004 * amp).toFixed(2)} ${(py - Math.max(0, Math.sin(ph2 + 1.6)) * s.w * .003 * amp).toFixed(1)}) skewX(${(Math.sin(ph2) * 3 * amp).toFixed(2)}) translate(0 ${(-py).toFixed(1)})`); } } }
        const bob = 0;
        const sq = 1, fx0 = (s.k === "swim" ? (Math.abs(s.fd ?? s.face) < .14 ? ((s.fd ?? s.face) < 0 ? -.14 : .14) : (s.fd ?? s.face)) : s.dir >= 0 ? 1 : -1) * sq, fx = photos[slugify(s.p.name)]?.left ? -fx0 : fx0;
        g.setAttribute("transform", `translate(${s.x + s.w / 2} ${s.y + s.h / 2 + bob}) scale(${fx} 1) rotate(${(s.pitch + (s.k === "swim" ? (s.tp ?? 0) * (s.face >= 0 ? 1 : 1) : 0)).toFixed(1)}) translate(${-s.w / 2} ${-s.h / 2})`);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [key]);

  return (
    <div className="tank-stack">
      <Backdrop bg={bg} H={H} />
      {hint && <span className="tank-hint">Tap the water, the fish will come</span>}
      <svg viewBox={`0 0 ${W} ${H}`} className="tank-svg tank-front" role="group" aria-label="Aquarium. Tap the water, the fish will come." onClick={(e) => { if ((e.target as Element).closest(".tank-item")) return; const r = e.currentTarget.getBoundingClientRect(); feedRef.current?.((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); setHint(false); }}>
        <defs><linearGradient id="glass-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2fbff" stopOpacity=".7" /><stop offset=".5" stopColor="#bfe9f5" stopOpacity=".25" /><stop offset="1" stopColor="#f2fbff" stopOpacity=".6" /></linearGradient><filter id="fish-shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="3" floodColor="#001418" floodOpacity=".16" /></filter></defs>
        {items.map((p, i) => {
          const sel = p.name === selectedName, ph = photos[slugify(p.name)], w = sizeOf(p, i, single, Z);
          return (
            <g key={p.name} ref={(el) => { if (el) refs.current[p.name] = el; }} className={"tank-item" + (sel ? " sel" : "")} onClick={() => onPick(p)} tabIndex={0} role="button" aria-label={p.name}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p); } }}>
              <g>
                {ph ? kind(p) === "floor" ? (() => {
                  const id = "cm" + i, hb = w / 2, y1 = hb * .46, y2 = hb * .58, X = -30, Y = -30, W = w + 60, Hh = hb + 60;
                  return (<g className="crawl">
                    <defs>
                      <linearGradient id={id + "g"} gradientUnits="userSpaceOnUse" x1="0" y1={y1} x2="0" y2={y2}><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
                      <linearGradient id={id + "h"} gradientUnits="userSpaceOnUse" x1="0" y1={y1} x2="0" y2={y2}><stop offset="0" stopColor="#000" /><stop offset="1" stopColor="#fff" /></linearGradient>
                      <mask id={id + "b"} maskUnits="userSpaceOnUse" x={X} y={Y} width={W} height={Hh}><rect x={X} y={Y} width={W} height={Hh} fill={`url(#${id}g)`} /></mask>
                      {Array.from({ length: BN }).map((_, k) => {
                        const d = w / BN, c = (j: number) => (j + .5) * d;
                        const first = k === 0, last = k === BN - 1;
                        const x1 = first ? c(0) : c(k - 1), x2 = last ? c(BN - 1) : c(k + 1);
                        const stops = first ? [["0", "#fff"], ["1", "#000"]] : last ? [["0", "#000"], ["1", "#fff"]] : [["0", "#000"], ["0.5", "#fff"], ["1", "#000"]];
                        const x1b = first ? c(0) : last ? c(BN - 2) : x1, x2b = first ? c(1) : last ? c(BN - 1) : x2;
                        return (<g key={k}>
                          <linearGradient id={id + "xg" + k} gradientUnits="userSpaceOnUse" x1={x1b} y1="0" x2={x2b} y2="0">{stops.map(([o, col]) => <stop key={o} offset={o} stopColor={col} />)}</linearGradient>
                          <mask id={id + "x" + k} maskUnits="userSpaceOnUse" x={X} y={Y} width={W} height={Hh}><rect x={X} y={Y} width={W} height={Hh} fill={`url(#${id}xg${k})`} /></mask>
                        </g>);
                      })}
                      <mask id={id + "l"} maskUnits="userSpaceOnUse" x={X} y={Y} width={W} height={Hh}><rect x={X} y={Y} width={W} height={Hh} fill={`url(#${id}h)`} /></mask>
                    </defs>
                    <g mask={`url(#${id}b)`}><image href={ph.src} width={w} height={hb} preserveAspectRatio="xMidYMid meet" /></g>
                    <g mask={`url(#${id}l)`}>
                      {Array.from({ length: BN }).map((_, k) => (
                        <g key={k} mask={`url(#${id}x${k})`}><g ref={(el) => { if (el) { const a = legs.current[p.name] || (legs.current[p.name] = []); a[k] = el; } }}><image href={ph.src} width={w} height={hb} preserveAspectRatio="xMidYMid meet" /></g></g>
                      ))}
                    </g>
                  </g>);
                })() : Array.from({ length: N }).map((_, k) => {
                  const sw = w / N, vw = sw + 3.2;
                  return (
                    <g key={k} ref={(el) => { if (el) (strips.current[p.name] ||= [])[k] = el; }}>
                      {kind(p) === "floor" ? (<>
                        <svg x={k * sw - 1.2} y={0} width={vw} height={w * .31} viewBox={`${k * sw - 1.2} 0 ${vw} ${w * .31}`} overflow="hidden"><image href={ph.src} width={w} height={w / 2} preserveAspectRatio="xMidYMid meet" /></svg>
                        <g ref={(el) => { if (el) (legs.current[p.name] ||= [])[k] = el; }}><svg x={k * sw - 1.2} y={w * .31} width={vw} height={w * .19} viewBox={`${k * sw - 1.2} ${w * .31} ${vw} ${w * .19}`} overflow="hidden"><image href={ph.src} width={w} height={w / 2} preserveAspectRatio="xMidYMid meet" /></svg></g>
                      </>) : (
                      <svg x={k * sw - 1.2} y={0} width={vw} height={w / 2} viewBox={`${k * sw - 1.2} 0 ${vw} ${w / 2}`} overflow="hidden">
                        <image href={ph.src} width={w} height={w / 2} preserveAspectRatio="xMidYMid meet" />
                      </svg>)}
                    </g>
                  );
                }) : isPlant(p) ? <g className="plant-sway" style={{ WebkitMaskImage: "linear-gradient(to bottom, #000 78%, transparent 96%)", maskImage: "linear-gradient(to bottom, #000 78%, transparent 96%)" }}><image href={p.img} width={w} height={w / 2} preserveAspectRatio="xMidYMax meet" /></g> : <FishArt art={p.art} style={{ overflow: "visible" }} width={w} height={w / 2} />}
              </g>
            </g>
          );
        })}
        {Array.from({ length: 9 }).map((_, i) => <circle key={i} ref={(el) => { if (el) flakeRefs.current[i] = el; }} r={3.6} fill="#e8b25a" stroke="#fff3c4" strokeWidth="1" opacity="0" />)}
        <rect x="3" y="3" width={W - 6} height={H - 6} rx="34" fill="none" stroke="url(#glass-edge)" strokeWidth="6" />
        <rect x="12" y="12" width={W - 24} height={H - 24} rx="28" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="2" />
        <path d={`M30 40 C28 140 28 330 34 ${H - 70}`} stroke="#fff" strokeOpacity=".2" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d={`M${W - 30} 60 C${W - 28} 160 ${W - 28} 330 ${W - 34} ${H - 90}`} stroke="#fff" strokeOpacity=".12" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M80 12 C300 8 520 8 760 12" stroke="#fff" strokeOpacity=".28" strokeWidth="4" strokeLinecap="round" fill="none" />
        </svg>
    </div>
  );
}

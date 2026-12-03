"use client";
import { useEffect, useRef } from "react";
import FishArt from "./FishArt";
import Backdrop from "./Backdrop";
import { slugify, type Product } from "@/lib/data";
import type { Photo } from "@/lib/photos";

const N = 18; // body strips used to bend photo fish
const W = 1200, H = 520, FLOOR = 428;
const SWIM = ["guppy", "platy", "sword", "cichlid", "danio", "betta", "angel"];
const kind = (p: Product) => (SWIM.includes(p.art.t) ? "swim" : p.art.t === "shrimp" || p.art.t === "cray" ? "floor" : "still");

const sizeOf = (p: Product, i: number, single: boolean) => { const k = kind(p); return single ? (k === "swim" ? 460 : k === "floor" ? 420 : 300) : (k === "swim" ? 130 + (i % 3) * 22 : k === "floor" ? 110 : 120); };

// A flat, glow-lit aquarium. `items` are the products shown; the selected one is drawn large.
export default function Tank({ items, selectedName, single, onPick, photos, bg }: { items: Product[]; selectedName: string; single: boolean; onPick: (p: Product) => void; photos: Record<string, Photo>; bg?: string | null }) {
  const refs = useRef<Record<string, SVGGElement>>({});
  const strips = useRef<Record<string, SVGGElement[]>>({});
  const key = items.map((p) => p.name).join("|") + (single ? "#1" : "#0");

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st: any[] = items.map((p, i) => {
      const k = kind(p), size = sizeOf(p, i, single);
      const w = size, h = size / 2;
      const x = single ? (W - w) / 2 : 70 + ((i * 197) % (W - w - 140));
      const y = k === "swim" ? (single ? 120 : 70 + ((i * 83) % 250)) : k === "floor" ? FLOOR - h * .75 : FLOOR - h * .85;
      return { p, k, w, h, x, y, tx: x, ty: y, vx: 0, dir: 1, ph: i * 1.7, wait: 0 };
    });
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      st.forEach((s) => {
        const g = refs.current[s.p.name];
        if (!g) return;
        s.ph += dt;
        if (s.k === "swim" && !reduce) {
          s.wait -= dt;
          if (s.wait <= 0 || Math.hypot(s.tx - s.x, s.ty - s.y) < 8) {
            const m = single ? 120 : 60;
            s.tx = m + Math.random() * (W - s.w - m * 2);
            s.ty = (single ? 70 : 50) + Math.random() * (single ? 170 : 270);
            s.wait = 3 + Math.random() * 4;
          }
          const sp = single ? 38 : 28 + (s.w % 30);
          const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy) || 1;
          s.x += (dx / d) * sp * dt; s.y += (dy / d) * sp * .5 * dt;
          if (Math.abs(dx) > 14) s.dir += ((dx > 0 ? 1 : -1) - s.dir) * Math.min(1, dt * 6);
        } else if (s.k === "floor" && !reduce) {
          s.x += Math.sin(s.ph * .35 + s.w) * 14 * dt; s.x = Math.max(60, Math.min(W - s.w - 60, s.x));
          s.dir = Math.cos(s.ph * .35 + s.w) >= 0 ? 1 : -1;
        }
        const sg = strips.current[s.p.name];
        if (sg && !reduce) {
          const left = !!photos[slugify(s.p.name)]?.left, moving = s.k === "swim" ? 1 : .5;
          for (let k = 0; k < N; k++) {
            if (!sg[k]) continue;
            const u = (k + .5) / N, t = left ? u : 1 - u; // t: 0 at the head, 1 at the tail tip
            const a = s.h * moving * (.006 + .07 * t * t), wv = s.ph * 6.2 - t * 5.4;
            sg[k].setAttribute("transform", `translate(${(a * .35 * Math.sin(wv + 1.3)).toFixed(2)} ${(a * Math.sin(wv)).toFixed(2)})`);
          }
        }
        const bob = s.k === "swim" ? Math.sin(s.ph * 2.2) * 3 : 0;
        const fx0 = Math.abs(s.dir) < .25 ? (s.dir < 0 ? -.25 : .25) : s.dir, fx = photos[slugify(s.p.name)]?.left ? -fx0 : fx0;
        g.setAttribute("transform", `translate(${s.x + s.w / 2} ${s.y + bob}) scale(${fx} 1) translate(${-s.w / 2} 0)`);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [key]);

  return (
    <div className="tank-stack">
      <Backdrop bg={bg} />
      <svg viewBox={`0 0 ${W} ${H}`} className="tank-svg tank-front" role="group" aria-label="Aquarium">
        <defs><linearGradient id="glass-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2fbff" stopOpacity=".7" /><stop offset=".5" stopColor="#bfe9f5" stopOpacity=".25" /><stop offset="1" stopColor="#f2fbff" stopOpacity=".6" /></linearGradient><filter id="fish-shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="3" floodColor="#001418" floodOpacity=".16" /></filter></defs>
        {items.map((p, i) => {
          const sel = p.name === selectedName, ph = photos[slugify(p.name)], w = sizeOf(p, i, single);
          return (
            <g key={p.name} ref={(el) => { if (el) refs.current[p.name] = el; }} className={"tank-item" + (sel ? " sel" : "")} onClick={() => onPick(p)} tabIndex={0} role="button" aria-label={p.name}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p); } }}>
              <g filter="url(#fish-shadow)">
                {ph ? Array.from({ length: N }).map((_, k) => {
                  const sw = w / N, vw = sw + 3.2;
                  return (
                    <g key={k} ref={(el) => { if (el) (strips.current[p.name] ||= [])[k] = el; }}>
                      <svg x={k * sw - 1.2} y={0} width={vw} height={w / 2} viewBox={`${k * sw - 1.2} 0 ${vw} ${w / 2}`} overflow="hidden">
                        <image href={ph.src} width={w} height={w / 2} preserveAspectRatio="xMidYMid meet" />
                      </svg>
                    </g>
                  );
                }) : <FishArt art={p.art} style={{ overflow: "visible" }} width={w} height={w / 2} />}
              </g>
            </g>
          );
        })}
        <rect x="3" y="3" width={W - 6} height={H - 6} rx="34" fill="none" stroke="url(#glass-edge)" strokeWidth="6" />
        <rect x="12" y="12" width={W - 24} height={H - 24} rx="28" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="2" />
        <path d={`M30 40 C28 140 28 330 34 ${H - 70}`} stroke="#fff" strokeOpacity=".2" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d={`M${W - 30} 60 C${W - 28} 160 ${W - 28} 330 ${W - 34} ${H - 90}`} stroke="#fff" strokeOpacity=".12" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M80 12 C300 8 520 8 760 12" stroke="#fff" strokeOpacity=".28" strokeWidth="4" strokeLinecap="round" fill="none" />
        </svg>
    </div>
  );
}

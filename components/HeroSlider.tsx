"use client";
import { useEffect, useRef, useState } from "react";
import { heroImg, type Cta, type Hero, type Pos9 } from "@/lib/hero";
import { WaGlyph } from "./SocialIcon";

/** Shop-style banner slider at the top of the page. Everything (pictures, words, buttons, effect, speed) is set in Admin → Hero. */
export type HeroPreview = { device: "desktop" | "mobile"; index: number };
export default function HeroSlider({ hero, wa, onWa, preview }: { hero: Hero; wa: (text: string) => string; onWa: (title: string) => void; preview?: HeroPreview }) {
  const n = hero.slides.length, [i0, setI] = useState(0), i = preview ? Math.min(preview.index, Math.max(0, n - 1)) : i0, [hold, setHold] = useState(false), [reduce, setReduce] = useState(false), x0 = useRef<number | null>(null);
  useEffect(() => { try { setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch {} }, []);
  useEffect(() => { if (preview || !hero.autoplay || n < 2 || hold || reduce) return; const t = setInterval(() => setI((v) => (v + 1) % n), hero.interval * 1000); return () => clearInterval(t); }, [n, hold, reduce, hero.interval, hero.autoplay, preview]);
  if ((!hero.on && !preview) || !n) return null;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  const dev = preview?.device;
  const cta = (c: Cta, title: string) => {
    if (!c.on || !c.label) return null;
    const wa_ = c.link.startsWith("wa:"), ext = wa_ || c.newTab || /^https:/.test(c.link);
    const href = preview && !dev ? "#" : wa_ ? wa(c.link.slice(3) || `Hello, I am interested in ${title || "your fish"}. Please share availability and price.`) : c.link || "#";
    const main = c.bg || (c.style === "filled" ? "#ffffff" : "#ffffff"), txt = c.fg || (c.style === "filled" ? "#15121c" : main);
    const st: React.CSSProperties = { fontSize: c.size, fontWeight: Number(c.weight), minHeight: c.h, paddingInline: c.padX, borderRadius: c.radius, width: c.wide ? "100%" : undefined, color: txt, boxShadow: c.shadow ? "0 8px 22px rgba(0,0,0,.35)" : undefined,
      ...(c.style === "filled" ? { background: main, border: c.border ? `${c.border}px solid ${main}` : "none" } : c.style === "outline" ? { background: "transparent", border: `${Math.max(1, c.border)}px solid ${main}` } : { background: "transparent", border: "none", textDecoration: "underline" }) };
    const icon = c.icon ? <span aria-hidden="true">{c.icon}</span> : wa_ && !c.icon ? <WaGlyph size={18} /> : null;
    return <a key={c.id} className={"hs-btn" + (c.hideM ? " hide-m" : "") + (c.hideD ? " hide-d" : "")} style={st} href={href} {...(ext && !preview ? { target: "_blank", rel: "noreferrer" } : {})} onClick={(e) => { if (preview) e.preventDefault(); else if (wa_) onWa(title); }}>{!c.iconRight && icon}{c.label}{c.iconRight && icon}</a>;
  };
  return (
    <section className={`hs h-${hero.height} fx-${hero.effect}` + (preview ? " in-admin" + (preview.device === "mobile" ? " m" : "") : "")} aria-roledescription="carousel" aria-label="Featured"
      onMouseEnter={() => !preview && setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; }} onTouchEnd={(e) => { if (x0.current !== null) { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 45) go(d < 0 ? 1 : -1); x0.current = null; } }}>
      <div className="hs-track" style={hero.effect === "slide" ? { transform: `translateX(-${i * 100}%)` } : undefined}>
        {hero.slides.map((s, k) => (
          <div key={k} className={"hs-slide" + (k === i ? " on" : "")} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} aria-hidden={k !== i || undefined}>
            <picture>
              {s.mimg && <source media="(max-width: 640px)" srcSet={heroImg(s.mimg)} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview?.device === "mobile" && s.mimg ? heroImg(s.mimg) : heroImg(s.img)} alt="" loading={k === 0 ? "eager" : "lazy"} decoding="async" style={{ "--px": `${s.pos[0]}%`, "--py": `${s.pos[1]}%`, "--mx": `${s.mpos[0]}%`, "--my": `${s.mpos[1]}%` } as React.CSSProperties} />
            </picture>
            <div className="hs-shade" style={{ opacity: s.overlay / 100, ...(s.ovc !== "#000000" ? { background: `linear-gradient(90deg, ${s.ovc} 0%, color-mix(in srgb, ${s.ovc} 55%, transparent) 55%, transparent 100%)` } : null) }} />
            <div className={"hs-copy al-" + s.align + " v-" + s.v}>
              {s.tag && <span className="hs-tag">{s.tag}</span>}
              {s.title && (k === 0 ? <h1>{s.title}</h1> : <h2>{s.title}</h2>)}
              {s.sub && <p>{s.sub}</p>}
              {k === i && s.btns.some((c) => c.pos === "flow" && c.on) && <div className="hs-btns">{s.btns.filter((c) => c.pos === "flow").map((c) => cta(c, s.title))}</div>}
            </div>
            {k === i && s.btns.some((c) => c.pos !== "flow" && c.on) && <div className="hs-zones">{(["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"] as Pos9[]).map((z) => { const l = s.btns.filter((c) => c.pos === z && c.on); return l.length ? <div key={z} className={"hs-z z-" + z}>{l.map((c) => cta(c, s.title))}</div> : null; })}</div>}
          </div>
        ))}
      </div>
      {hero.arrows && n > 1 && <><button type="button" className="hs-nav prev" onClick={() => go(-1)} aria-label="Previous">&#8249;</button><button type="button" className="hs-nav next" onClick={() => go(1)} aria-label="Next">&#8250;</button></>}
      {hero.dots && n > 1 && <div className="hs-dots" role="tablist" aria-label="Choose slide">{hero.slides.map((_, k) => <button type="button" key={k} role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}`} className={k === i ? "on" : ""} onClick={() => setI(k)} />)}</div>}
    </section>
  );
}

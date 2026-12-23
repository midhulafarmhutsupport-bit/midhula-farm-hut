"use client";
import { useEffect, useRef, useState } from "react";
import { heroImg, type Hero, type HeroBtn } from "@/lib/hero";
import { WaGlyph } from "./SocialIcon";

/** Shop-style banner slider at the top of the page. Everything (pictures, words, buttons, effect, speed) is set in Admin → Hero. */
export type HeroPreview = { device: "desktop" | "mobile"; index: number };
export default function HeroSlider({ hero, wa, onWa, preview }: { hero: Hero; wa: (text: string) => string; onWa: (title: string) => void; preview?: HeroPreview }) {
  const n = hero.slides.length, [i0, setI] = useState(0), i = preview ? Math.min(preview.index, Math.max(0, n - 1)) : i0, [hold, setHold] = useState(false), [reduce, setReduce] = useState(false), x0 = useRef<number | null>(null);
  useEffect(() => { try { setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch {} }, []);
  useEffect(() => { if (preview || !hero.autoplay || n < 2 || hold || reduce) return; const t = setInterval(() => setI((v) => (v + 1) % n), hero.interval * 1000); return () => clearInterval(t); }, [n, hold, reduce, hero.interval, hero.autoplay, preview]);
  if ((!hero.on && !preview) || !n) return null;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  const link = (b: HeroBtn, title: string) => {
    if (!b.on) return null;
    const cls = "hs-btn" + (b.kind === "whatsapp" ? " wa" : "");
    const props = b.kind === "whatsapp" ? { href: preview ? "#" : wa(`Hello, I am interested in ${title || "your fish"}. Please share availability and price.`), target: "_blank", rel: "noreferrer", onClick: (e: React.MouseEvent) => { if (preview) e.preventDefault(); else onWa(title); } }
      : b.kind === "url" ? { href: b.url, ...(b.url.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {}) } : { href: preview ? "#" : b.kind === "offers" ? "#offers" : "#shop", ...(preview ? { onClick: (e: React.MouseEvent) => e.preventDefault() } : {}) };
    return <a className={cls} {...props}>{b.kind === "whatsapp" && <WaGlyph size={18} />}{b.label}</a>;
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
            <div className="hs-shade" style={{ opacity: s.overlay / 100 }} />
            <div className={"hs-copy al-" + s.align}>
              {s.tag && <span className="hs-tag">{s.tag}</span>}
              {s.title && (k === 0 ? <h1>{s.title}</h1> : <h2>{s.title}</h2>)}
              {s.sub && <p>{s.sub}</p>}
              {(s.b1.kind !== "none" || s.b2.kind !== "none") && <div className="hs-btns">{k === i ? <>{link(s.b1, s.title)}{link(s.b2, s.title)}</> : null}</div>}
            </div>
          </div>
        ))}
      </div>
      {hero.arrows && n > 1 && <><button type="button" className="hs-nav prev" onClick={() => go(-1)} aria-label="Previous">&#8249;</button><button type="button" className="hs-nav next" onClick={() => go(1)} aria-label="Next">&#8250;</button></>}
      {hero.dots && n > 1 && <div className="hs-dots" role="tablist" aria-label="Choose slide">{hero.slides.map((_, k) => <button type="button" key={k} role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}`} className={k === i ? "on" : ""} onClick={() => setI(k)} />)}</div>}
    </section>
  );
}

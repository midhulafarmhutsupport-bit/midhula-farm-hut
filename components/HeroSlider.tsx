"use client";
import { useEffect, useRef, useState } from "react";
import { heroImg, type Hero, type HeroBtn } from "@/lib/hero";
import { WaGlyph } from "./SocialIcon";

/** Shop-style banner slider at the top of the page. Everything (pictures, words, buttons, effect, speed) is set in Admin → Hero. */
export default function HeroSlider({ hero, wa, onWa }: { hero: Hero; wa: (text: string) => string; onWa: (title: string) => void }) {
  const n = hero.slides.length, [i, setI] = useState(0), [hold, setHold] = useState(false), [reduce, setReduce] = useState(false), x0 = useRef<number | null>(null);
  useEffect(() => { try { setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch {} }, []);
  useEffect(() => { if (n < 2 || hold || reduce) return; const t = setInterval(() => setI((v) => (v + 1) % n), hero.interval * 1000); return () => clearInterval(t); }, [n, hold, reduce, hero.interval]);
  if (!hero.on || !n) return null;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  const link = (b: HeroBtn, title: string) => {
    if (b.kind === "none") return null;
    const cls = "hs-btn" + (b.kind === "whatsapp" ? " wa" : "");
    const props = b.kind === "whatsapp" ? { href: wa(`Hello, I am interested in ${title || "your fish"}. Please share availability and price.`), target: "_blank", rel: "noreferrer", onClick: () => onWa(title) }
      : b.kind === "url" ? { href: b.url, ...(b.url.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {}) } : { href: b.kind === "offers" ? "#offers" : "#shop" };
    return <a className={cls} {...props}>{b.kind === "whatsapp" && <WaGlyph size={18} />}{b.label}</a>;
  };
  return (
    <section className={`hs h-${hero.height} fx-${hero.effect}`} aria-roledescription="carousel" aria-label="Featured"
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; }} onTouchEnd={(e) => { if (x0.current !== null) { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 45) go(d < 0 ? 1 : -1); x0.current = null; } }}>
      <div className="hs-track" style={hero.effect === "slide" ? { transform: `translateX(-${i * 100}%)` } : undefined}>
        {hero.slides.map((s, k) => (
          <div key={k} className={"hs-slide" + (k === i ? " on" : "")} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} aria-hidden={k !== i || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImg(s.img)} alt="" loading={k === 0 ? "eager" : "lazy"} decoding="async" />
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

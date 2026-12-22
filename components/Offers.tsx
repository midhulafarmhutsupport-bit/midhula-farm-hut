"use client";
import { useEffect, useRef, useState } from "react";
import type { Offer } from "@/lib/offerTypes";
import type { LiveStyle } from "@/lib/liveStyle";
import LiveBadge from "./LiveBadge";

const daysLeft = (end: string | null) => {
  if (!end) return null;
  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const d = Math.round((Date.parse(end) - Date.parse(today)) / 86400000);
  return d < 0 ? null : d;
};
const endLabel = (end: string | null) => {
  const d = daysLeft(end); if (d === null || !end) return null;
  if (d === 0) return "Ends today";
  if (d === 1) return "Ends tomorrow";
  if (d <= 7) return `${d} days left`;
  return "Until " + new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

/** Offer posts: a poster, a price and one tap to order on WhatsApp. Shown right under the aquarium so they are seen first. */
/** Offer video: plays muted by itself while it is on screen (like the reels). */
function Clip({ src, poster }: { src: string; poster?: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current; if (!v || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.5 });
    io.observe(v); return () => io.disconnect();
  }, []);
  // eslint-disable-next-line jsx-a11y/media-has-caption
  return <video ref={ref} src={src} poster={poster ?? undefined} muted loop playsInline preload="metadata" />;
}

const num = (t: string) => { const n = parseFloat(t.replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : 0; };
const discount = (o: Offer) => { const a = num(o.original), b = num(o.price); return a > 0 && b > 0 && b < a ? Math.round((1 - b / a) * 100) : 0; };
const AV = { few_left: "Few left", sold_out: "Sold out" } as const;
type Lay = "featured" | "grid" | "banner";

export default function Offers({ offers, href, onOrder, label, fishFor, onFish, live }: { offers: Offer[]; href: (o: Offer) => string; onOrder: (o: Offer) => void; label: string; fishFor: (o: Offer) => { slug: string; name: string }[]; onFish: (slug: string) => void; live?: LiveStyle | null }) {
  const [big, setBig] = useState<Offer | null>(null);
  useEffect(() => {
    if (!big) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(null); };
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [big]);
  if (!offers.length) return null;
  const lay = (o: Offer): Lay => (o.layout !== "auto" ? o.layout : offers.length === 1 ? "featured" : "grid");
  const price = (o: Offer) => (o.price || o.original) && (
    <div className="offer-meta">
      {o.price && <b className="offer-price">{o.price}</b>}
      {o.original && <s className="offer-was">{o.original}</s>}
      {discount(o) > 0 && <span className="offer-off">{discount(o)}% off</span>}
    </div>
  );
  return (
    <section className="offers wrap" id="offers" aria-labelledby="offers-h">
      <div className="sec-head"><div><span className="eyebrow">{live && (live.where === "offers" || live.where === "both") ? <LiveBadge look={live} /> : null}</span><h2 id="offers-h">Offers</h2></div><p>Limited offers from the farm. Tap Order and chat with us on WhatsApp.</p></div>
      <div className="offer-grid">
        {offers.map((o) => {
          const end = endLabel(o.endsOn), l = lay(o), media = o.image || o.video, sold = o.availability === "sold_out";
          return (
            <article className={`offer lay-${l}` + (o.pinned ? " pinned" : "") + (sold ? " sold" : "")} key={o.id}>
              {media && (
                <button type="button" className="offer-img" onClick={() => setBig(o)} aria-label={`Open ${o.title}`}>
                  {o.video ? <Clip src={o.video} poster={o.image} /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={o.image!} alt={o.title} loading="lazy" decoding="async" />}
                  {o.badge && <span className="offer-badge">{o.badge}</span>}
                  {o.availability && <span className={"offer-av av-" + o.availability}>{AV[o.availability]}</span>}
                </button>
              )}
              <div className="offer-body">
                {!media && o.badge && <span className="offer-badge flat">{o.badge}</span>}
                <h3>{o.title}</h3>
                {o.body && <p className="offer-txt">{o.body}</p>}
                {l !== "banner" && fishFor(o).length > 0 && <div className="offer-fish" aria-label="Fish in this offer">{fishFor(o).map((f) => <button type="button" key={f.slug} onClick={() => onFish(f.slug)}>{f.name}</button>)}</div>}
                {price(o)}
                {end && <span className={"offer-end" + (daysLeft(o.endsOn)! <= 1 ? " hot" : "")}>{end}</span>}
                <div className="offer-act">
                  <a className="btn btn-wa" target="_blank" rel="noreferrer" href={href(o)} onClick={() => onOrder(o)}>{sold ? "Ask when back" : label}</a>
                  <button type="button" className="btn sec sm" onClick={() => setBig(o)}>Details</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {big && (
        <div className="offer-lb" role="dialog" aria-modal="true" aria-label={big.title} onClick={() => setBig(null)}>
          <div className="offer-dt" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lb-x" onClick={() => setBig(null)} aria-label="Close">&times;</button>
            {(big.image || big.video) && <div className="offer-dt-media">{big.video
              // eslint-disable-next-line jsx-a11y/media-has-caption
              ? <video src={big.video} poster={big.image ?? undefined} controls playsInline preload="metadata" />
              : /* eslint-disable-next-line @next/next/no-img-element */ <img src={big.image!} alt={big.title} />}</div>}
            <div className="offer-dt-info">
              {big.badge && <span className="offer-badge flat">{big.badge}</span>}
              <h3>{big.title}</h3>
              {big.body && <p>{big.body}</p>}
              {big.details && <p className="offer-details">{big.details}</p>}
              {fishFor(big).length > 0 && <div><small className="adm-muted">Included</small><div className="offer-fish">{fishFor(big).map((f) => <button type="button" key={f.slug} onClick={() => { setBig(null); onFish(f.slug); }}>{f.name}</button>)}</div></div>}
              {price(big)}
              {endLabel(big.endsOn) && <span className="offer-end">{endLabel(big.endsOn)}</span>}
              {big.availability && <span className={"offer-av flat av-" + big.availability}>{AV[big.availability]}</span>}
              <a className="btn btn-wa" target="_blank" rel="noreferrer" href={href(big)} onClick={() => onOrder(big)}>{big.availability === "sold_out" ? "Ask when back" : label}</a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

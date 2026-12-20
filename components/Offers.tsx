"use client";
import { useEffect, useRef, useState } from "react";
import type { Offer } from "@/lib/offerTypes";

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

export default function Offers({ offers, href, onOrder, label, fishFor, onFish }: { offers: Offer[]; href: (o: Offer) => string; onOrder: (o: Offer) => void; label: string; fishFor: (o: Offer) => { slug: string; name: string }[]; onFish: (slug: string) => void }) {
  const [big, setBig] = useState<Offer | null>(null);
  useEffect(() => {
    if (!big) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(null); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [big]);
  if (!offers.length) return null;
  return (
    <section className={"offers wrap" + (offers.length === 1 ? " one" : "")} id="offers" aria-labelledby="offers-h">
      <div className="sec-head"><div><span className="eyebrow"><span className="live-dot" aria-hidden="true" />Live now</span><h2 id="offers-h">Offers</h2></div><p>Limited offers from the farm. Tap Order and chat with us on WhatsApp.</p></div>
      <div className="offer-row">
        {offers.map((o) => {
          const end = endLabel(o.endsOn);
          return (
            <article className={"offer" + (o.pinned ? " pinned" : "")} key={o.id}>
              {(o.image || o.video) && (
                <button type="button" className="offer-img" onClick={() => setBig(o)} aria-label={`View ${o.title} full size`}>
                  {o.video ? <Clip src={o.video} poster={o.image} /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={o.image!} alt={o.title} loading="lazy" decoding="async" />}
                  {o.badge && <span className="offer-badge">{o.badge}</span>}
                </button>
              )}
              <div className="offer-body">
                {!o.image && !o.video && o.badge && <span className="offer-badge flat">{o.badge}</span>}
                <h3>{o.title}</h3>
                {o.body && <p>{o.body}</p>}
                {fishFor(o).length > 0 && <div className="offer-fish" aria-label="Fish in this offer">{fishFor(o).map((f) => <button type="button" key={f.slug} onClick={() => onFish(f.slug)}>{f.name}</button>)}</div>}
                <div className="offer-meta">
                  {o.price && <b className="offer-price">{o.price}</b>}
                  {end && <span className={"offer-end" + (daysLeft(o.endsOn)! <= 1 ? " hot" : "")}>{end}</span>}
                </div>
                <a className="btn btn-wa" target="_blank" rel="noreferrer" href={href(o)} onClick={() => onOrder(o)}>{label}</a>
              </div>
            </article>
          );
        })}
      </div>
      {big && (big.image || big.video) && (
        <div className="offer-lb" role="dialog" aria-modal="true" aria-label={big.title} onClick={() => setBig(null)}>
          {big.video
            // eslint-disable-next-line jsx-a11y/media-has-caption
            ? <video src={big.video} poster={big.image ?? undefined} controls autoPlay playsInline onClick={(e) => e.stopPropagation()} />
            : /* eslint-disable-next-line @next/next/no-img-element */ <img src={big.image!} alt={big.title} onClick={(e) => e.stopPropagation()} />}
          <a className="btn btn-wa" target="_blank" rel="noreferrer" href={href(big)} onClick={(e) => { e.stopPropagation(); onOrder(big); }}>{label}</a>
          <button type="button" className="lb-x" onClick={() => setBig(null)} aria-label="Close">&times;</button>
        </div>
      )}
    </section>
  );
}

"use client";
import { useEffect, useState } from "react";
import type { Offer } from "@/lib/offers";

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
export default function Offers({ offers, href, onOrder, label }: { offers: Offer[]; href: (o: Offer) => string; onOrder: (o: Offer) => void; label: string }) {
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
              {o.image && (
                <button type="button" className="offer-img" onClick={() => setBig(o)} aria-label={`View the ${o.title} poster full size`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.image} alt={o.title} loading="lazy" decoding="async" />
                  {o.badge && <span className="offer-badge">{o.badge}</span>}
                </button>
              )}
              <div className="offer-body">
                {!o.image && o.badge && <span className="offer-badge flat">{o.badge}</span>}
                <h3>{o.title}</h3>
                {o.body && <p>{o.body}</p>}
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
      {big && big.image && (
        <div className="offer-lb" role="dialog" aria-modal="true" aria-label={big.title} onClick={() => setBig(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={big.image} alt={big.title} onClick={(e) => e.stopPropagation()} />
          <a className="btn btn-wa" target="_blank" rel="noreferrer" href={href(big)} onClick={(e) => { e.stopPropagation(); onOrder(big); }}>{label}</a>
          <button type="button" className="lb-x" onClick={() => setBig(null)} aria-label="Close">&times;</button>
        </div>
      )}
    </section>
  );
}

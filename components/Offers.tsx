"use client";
import { useEffect, useRef, useState } from "react";
import { offBadge, pctOff, saved, chipParts, type Offer } from "@/lib/offerTypes";
import type { LiveStyle } from "@/lib/liveStyle";
import LiveBadge from "./LiveBadge";
import { WaGlyph } from "./SocialIcon";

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
function Clip({ src, poster, onMeta }: { src: string; poster?: string | null; onMeta?: (w: number, h: number) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current; if (!v || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.5 });
    io.observe(v); return () => io.disconnect();
  }, []);
  // eslint-disable-next-line jsx-a11y/media-has-caption
  return <video ref={ref} src={src.includes("#") ? src : src + "#t=0.1"} poster={poster ?? undefined} muted loop playsInline preload="metadata" onLoadedMetadata={(e) => onMeta?.(e.currentTarget.videoWidth, e.currentTarget.videoHeight)} />;
}

/** The picture or video of an offer, shown whole at its own shape (the card adapts to it), over a soft blurred copy of the picture so no space is ever empty.
 *  An offer with neither gets a small fish drawing, never a letter. */
function Pic({ o, cls, onClick, children }: { o: Offer; cls: string; onClick: () => void; children?: React.ReactNode }) {
  const [ar, setAr] = useState<number | null>(null);
  const r = ar ? Math.min(1.8, Math.max(0.7, ar)) : 0.8;
  const style = { "--ar": String(r), ...(o.image ? { "--bgi": `url("${o.image}")` } : {}) } as React.CSSProperties;
  return (
    <button type="button" className={cls + (o.video ? " has-v" : "") + (o.image || o.video ? "" : " none")} style={style} onClick={onClick} aria-label={`Open ${o.title}`}>
      {o.video ? <Clip src={o.video} poster={o.image} onMeta={(w, h) => h && setAr(w / h)} />
        : o.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={o.image} alt={o.title} loading="lazy" decoding="async" onLoad={(e) => e.currentTarget.naturalHeight && setAr(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
        : <svg className="lo-noimg" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 20c9-14 24-16 36-6l14-8-4 14 4 14-14-8C28 36 13 34 4 20z" fill="currentColor" opacity=".35" /><circle cx="18" cy="17" r="2.2" fill="currentColor" /></svg>}
      {children}
    </button>
  );
}

const discount = (o: Offer) => (o.showDiscount ? pctOff(o) : 0);
const AV = { few_left: "Few left", sold_out: "Sold out" } as const;

/** Counts down to the end of the offer's last day (India time). Placeholder until the browser has loaded, so server and page agree. */
function Countdown({ end }: { end: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null) return <div className="lo-count" aria-hidden="true"><span>Offer ends in</span><b>--d : --h : --m : --s</b></div>;
  const ms = Date.parse(`${end}T23:59:59+05:30`) - now;
  if (!(ms > 0)) return null;
  const t = Math.floor(ms / 1000), p = (n: number) => String(n).padStart(2, "0");
  return <div className="lo-count"><span>Offer ends in</span><b>{p(Math.floor(t / 86400))}d : {p(Math.floor((t % 86400) / 3600))}h : {p(Math.floor((t % 3600) / 60))}m : {p(t % 60)}s</b></div>;
}

export default function Offers({ offers, href, onOrder, label, fishFor, onFish, live }: { offers: Offer[]; href: (o: Offer) => string; onOrder: (o: Offer) => void; label: string; fishFor: (o: Offer) => { slug: string; name: string }[]; onFish: (slug: string) => void; live?: LiveStyle | null }) {
  const [big, setBig] = useState<Offer | null>(null);
  useEffect(() => {
    if (!big) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(null); };
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [big]);
  if (!offers.length) return null;
  const feat = offers.find((o) => o.layout === "featured") ?? offers[0];
  const rest = offers.filter((o) => o !== feat).slice(0, 4);
  const more = offers.length > 5;
  const price = (o: Offer) => (o.price || o.original) && (
    <div className="offer-meta">
      {o.price && <b className="offer-price">{o.price}</b>}
      {o.original && <s className="offer-was">{o.original}</s>}
      {discount(o) > 0 && <span className="offer-off">{discount(o)}% off</span>}
    </div>
  );
  const tags = (o: Offer) => (o.chips.length ? o.chips.map((c) => ({ key: c, name: chipParts(c).name, qty: chipParts(c).qty, slug: "" })) : fishFor(o).map((f) => ({ key: f.slug, name: f.name, qty: "", slug: f.slug })));
  const sold = (o: Offer) => o.availability === "sold_out";
  const fb = offBadge(feat), ft = tags(feat);
  return (
    <section className="offers lo wrap" id="offers" aria-labelledby="offers-h">
      <div className="lo-head">
        <div>
          <div className="lo-title">{live && live.on !== false && (live.where === "offers" || live.where === "both") ? <LiveBadge look={live} /> : null}<h2 id="offers-h">Live Offers</h2></div>
          <p>Limited-time offers from the farm. Order now on WhatsApp!</p>
        </div>
        <a className="lo-all" href="/offers">View all offers <span aria-hidden="true">&rarr;</span></a>
      </div>
      <article className={"lo-feat" + (sold(feat) ? " sold" : "")}>
        <Pic o={feat} cls="lo-poster" onClick={() => setBig(feat)}>
          {feat.availability && <span className={"offer-av av-" + feat.availability}>{AV[feat.availability]}</span>}
        </Pic>
        <div className="lo-info">
          <span className="lo-kicker">{/[a-z]/i.test(feat.badge) ? feat.badge : "Limited time offer"}</span>
          <h3>{feat.title}</h3>
          {feat.body && <p className="lo-body">{feat.body}</p>}
          {ft.length > 0 && <div className="lo-chips" aria-label="Included">{ft.map((c) => c.slug ? <button type="button" key={c.key} onClick={() => onFish(c.slug)}>{c.name}{c.qty && <i>{c.qty}</i>}</button> : <span key={c.key}>{c.name}{c.qty && <i>{c.qty}</i>}</span>)}</div>}
          {feat.highlights.length > 0 && <div className="lo-stats">{feat.highlights.map((h, i) => <div key={i}><b>{h.v}</b><span>{h.l}</span></div>)}</div>}
          <div className="lo-buy">
            {(feat.price || feat.original) && <div className="lo-price">{fb && <em>{fb}</em>}<div>{feat.price && <b>{feat.price}</b>}{feat.original && <s>{feat.original}</s>}{feat.showDiscount && saved(feat) > 0 && <small>You save ₹{saved(feat)}</small>}</div></div>}
            {feat.showCountdown && feat.endsOn && <Countdown end={feat.endsOn} />}
          </div>
          <a className="lo-wa" target="_blank" rel="noreferrer" href={href(feat)} onClick={() => onOrder(feat)}><WaGlyph size={20} />{sold(feat) ? "Ask when back" : label}</a>
        </div>
      </article>
      {rest.length > 0 && (
        <div className={"lo-row n" + rest.length}>
          {rest.map((o) => {
            const t = tags(o).slice(0, 3), b = offBadge(o);
            return (
              <article className={"lo-card" + (sold(o) ? " sold" : "")} key={o.id}>
                <Pic o={o} cls="lo-pic" onClick={() => setBig(o)}>
                  {(/[a-z]/i.test(o.badge) || b) && <span className="lo-tag">{b || o.badge}</span>}
                  {o.availability && <span className={"offer-av av-" + o.availability}>{AV[o.availability]}</span>}
                </Pic>
                <div className="lo-card-txt">
                  <h4>{o.title}</h4>
                  {(o.price || o.original) && <div className="lo-card-price">{o.price && <b>{o.price}</b>}{o.original && <s>{o.original}</s>}{discount(o) > 0 && !b && <em>{discount(o)}% off</em>}</div>}
                  {t.length > 0 && <div className="lo-card-chips">{t.map((c) => <span key={c.key}>{c.name}{c.qty && <i>{c.qty}</i>}</span>)}</div>}
                </div>
                <div className="lo-card-foot">
                  <a className="lo-card-wa" target="_blank" rel="noreferrer" href={href(o)} onClick={() => onOrder(o)}><WaGlyph size={16} />{sold(o) ? "Ask when back" : label}</a>
                  <button type="button" className="lo-go" onClick={() => setBig(o)} aria-label={`See details of ${o.title}`}>&rarr;</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {more && <p className="lo-more"><a href="/offers">See all {offers.length} offers</a></p>}
      {big && (
        <div className="offer-lb" role="dialog" aria-modal="true" aria-label={big.title} onClick={() => setBig(null)}>
          <div className="offer-dt" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lb-x" onClick={() => setBig(null)} aria-label="Close">&times;</button>
            {(big.image || big.video) && <div className={"offer-dt-media" + (big.video ? " has-v" : "")} style={big.image && !big.video ? ({ "--bgi": `url("${big.image}")` } as React.CSSProperties) : undefined}>{big.video
              // eslint-disable-next-line jsx-a11y/media-has-caption
              ? <video src={big.video} poster={big.image ?? undefined} controls playsInline preload="metadata" />
              : /* eslint-disable-next-line @next/next/no-img-element */ <img src={big.image!} alt={big.title} />}</div>}
            <div className="offer-dt-info">
              {big.badge && <span className="offer-badge flat">{big.badge}</span>}
              <h3>{big.title}</h3>
              {big.body && <p>{big.body}</p>}
              {big.details && <p className="offer-details">{big.details}</p>}
              {tags(big).length > 0 && <div><small className="adm-muted">Included</small><div className="offer-fish">{tags(big).map((f) => f.slug ? <button type="button" key={f.key} onClick={() => { setBig(null); onFish(f.slug); }}>{f.name}</button> : <span key={f.key} className="offer-chip">{f.name}</span>)}</div></div>}
              {price(big)}
              {endLabel(big.endsOn) && <span className="offer-end">{endLabel(big.endsOn)}</span>}
              {big.availability && <span className={"offer-av flat av-" + big.availability}>{AV[big.availability]}</span>}
              <a className="btn btn-wa" target="_blank" rel="noreferrer" href={href(big)} onClick={() => onOrder(big)}><WaGlyph size={16} />{big.availability === "sold_out" ? "Ask when back" : label}</a>
              <a className="btn sec sm" href={`/offers/${big.id}`}>Open page</a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

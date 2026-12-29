"use client";
import { createPortal } from "react-dom";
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
  useEffect(() => { const v = ref.current; if (v && v.readyState >= 1 && v.videoHeight) onMeta?.(v.videoWidth, v.videoHeight); }, []); // eslint-disable-line react-hooks/exhaustive-deps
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
  const imgRef = useRef<HTMLImageElement>(null);
  // An image that finished loading before the page became interactive never fires onLoad again, so look at it once here.
  useEffect(() => { const i = imgRef.current; if (i?.complete && i.naturalHeight) setAr(i.naturalWidth / i.naturalHeight); }, []);
  const r = 4 / 3;
  const style = { "--ar": String(r), ...(o.image ? { "--bgi": `url("${o.image}")` } : {}) } as React.CSSProperties;
  return (
    <button type="button" className={cls + (o.video ? " has-v" : "") + (o.image || o.video ? "" : " none")} style={style} onClick={onClick} aria-label={`Open ${o.title}`}>
      {o.video ? <Clip src={o.video} poster={o.image} onMeta={(w, h) => h && setAr(w / h)} />
        : o.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img ref={imgRef} src={o.image} alt={o.title} loading="lazy" decoding="async" onLoad={(e) => e.currentTarget.naturalHeight && setAr(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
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

export default function Offers({ title = "Live Offers", offers, href, onOrder, label, fishFor, onFish, onOpenFish, live, all }: { all?: boolean; title?: string; onOpenFish?: (o: Offer, name?: string) => boolean; offers: Offer[]; href: (o: Offer) => string; onOrder: (o: Offer) => void; label: string; fishFor: (o: Offer) => { slug: string; name: string }[]; onFish: (slug: string) => void; live?: LiveStyle | null }) {
  const [big, setBig] = useState<Offer | null>(null);
  useEffect(() => {
    if (!big) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(null); };
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [big]);
  useEffect(() => {
    // A click on the moving bar (or a link like /#offer-<id>) opens that offer with its picture or video.
    const open = (h: string) => { const m = h.match(/^#offer-([\w-]+)$/), o = m && offers.find((x) => x.id === m[1]); if (o) { setBig(o); document.getElementById("offers")?.scrollIntoView({ block: "start" }); return true; } return false; };
    if (open(location.hash)) history.replaceState(null, "", "#offers");
    const onClick = (e: MouseEvent) => { const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#offer-"]'); if (a && open(a.getAttribute("href") ?? "")) { e.preventDefault(); history.replaceState(null, "", "#offers"); } };
    document.addEventListener("click", onClick); return () => document.removeEventListener("click", onClick);
  }, [offers]);
  if (!offers.length) return null;
  const list = offers.slice(0, all ? 60 : 30);
  const more = !all && offers.length > 6;
  const price = (o: Offer) => (o.price || o.original) && (
    <div className="offer-meta">
      {o.price && <b className="offer-price">{o.price}</b>}
      {o.original && <s className="offer-was">{o.original}</s>}
      {discount(o) > 0 && <span className="offer-off">{discount(o)}% off</span>}
    </div>
  );
  const tags = (o: Offer) => (o.chips.length ? o.chips.map((c) => ({ key: c, name: chipParts(c).name, qty: chipParts(c).qty, slug: "" })) : fishFor(o).map((f) => ({ key: f.slug, name: f.name, qty: "", slug: f.slug })));
  const sold = (o: Offer) => o.availability === "sold_out";
  return (
    <section className="offers lo wrap" id="offers" aria-labelledby="offers-h">
      <div className="lo-head">
        <div>
          <div className="lo-title">{live && live.on !== false && (live.where === "offers" || live.where === "both") ? <LiveBadge look={live} /> : null}{title && <h2 id="offers-h">{title}</h2>}</div>
          <p>Limited-time offers from the farm. Order now on WhatsApp!</p>
        </div>
        {!all && <a className="lo-all" href="/offers">View all offers{list.length > Math.min(live?.maxM ?? 6, live?.maxD ?? 9) ? ` (${list.length})` : ""} <span aria-hidden="true">&rarr;</span></a>}
      </div>
      <div className={"lo-row n" + Math.min(list.length, 3)}>
        {list.map((o, oi) => {
          const t = tags(o).slice(0, 4), tag = offBadge(o) || (/[a-z]/i.test(o.badge) ? o.badge : ""), sv = o.showDiscount ? saved(o) : 0;
          return (
            <article className={"lo-card" + (sold(o) ? " sold" : "") + (!all && oi >= (live?.maxM ?? 6) ? " lo-xm" : "") + (!all && oi >= (live?.maxD ?? 9) ? " lo-xd" : "")} key={o.id}>
              <Pic o={o} cls="lo-pic" onClick={() => { if (!onOpenFish?.(o)) setBig(o); }}>
                {tag && <span className="lo-tag">{tag}</span>}
                {o.availability && <span className={"offer-av av-" + o.availability}>{AV[o.availability]}</span>}
              </Pic>
              <div className="lo-card-txt">
                <h4><button type="button" className="lo-link" onClick={() => { if (!onOpenFish?.(o)) setBig(o); }}>{o.title}</button></h4>
                {t.length > 0 && <div className="lo-card-chips">{t.map((c) => <button type="button" className="lo-chip" key={c.key} onClick={() => { if (!onOpenFish?.(o, c.name)) setBig(o); }} title={`See ${c.name}`}>{c.name}{c.qty && <i>{c.qty}</i>}</button>)}</div>}
                {(o.price || o.original) && <div className="lo-card-price">{o.price && <b>{o.price}</b>}{o.original && <s>{o.original}</s>}{sv > 0 && <small>You save ₹{sv}</small>}</div>}
                {o.showCountdown && o.endsOn && <Countdown end={o.endsOn} />}
              </div>
              <div className="lo-card-foot">
                <a className="lo-card-wa" target="_blank" rel="noreferrer" href={href(o)} onClick={() => onOrder(o)}><WaGlyph size={17} />{sold(o) ? "Ask when back" : label}</a>
                <button type="button" className="lo-go" onClick={() => setBig(o)} aria-label={`See details of ${o.title}`}>&rarr;</button>
              </div>
            </article>
          );
        })}
      </div>
      {more && <p className="lo-more"><a href="/offers">See all {offers.length} offers</a></p>}
      {big && typeof document !== "undefined" && createPortal(
        <div className="offer-lb" role="dialog" aria-modal="true" aria-label={big.title} onClick={() => setBig(null)}>
          <div className="offer-dt" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lb-x" onClick={() => setBig(null)} aria-label="Close">&times;</button>
            {(big.image || big.video) && <div className={"offer-dt-media" + (big.video ? " has-v" : "")}>{big.video
              // eslint-disable-next-line jsx-a11y/media-has-caption
              ? <video src={big.video} poster={big.image ?? undefined} controls playsInline autoPlay preload="auto" ref={(v) => { if (v && v.paused) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); }} />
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
      , document.body)}
    </section>
  );
}

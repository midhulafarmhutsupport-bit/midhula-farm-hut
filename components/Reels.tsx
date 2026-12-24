"use client";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/data";
import { buildReelMessage, fmtQty, isPack, qtyProblem, type OrderLine, type ReelTag } from "@/lib/reelTags";

export type ReelView = { id: string; code: string; kind: string; title: string; slugs: string[]; names: string[]; video?: string | null; description?: string; thumb?: string | null; tags?: ReelTag[]; waOn?: boolean; waText?: string };

/** The reel's own video file: plays by itself (muted) while on screen, like scrolling reels. Tap = pause/play, speaker button = sound. */
function VideoPlayer({ src, title, poster }: { src: string; title: string; poster?: string | null }) {
  const v = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true), [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = v.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.6) el.play().then(() => setPaused(false)).catch(() => {});
      else el.pause();
    }, { threshold: [0, 0.6] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="reel-vid">
      <video ref={v} poster={poster ?? undefined} src={src + "#t=0.1"} muted={muted} loop playsInline preload="metadata" aria-label={title || "Reel video"} onClick={() => { const el = v.current; if (!el) return; if (el.paused) { el.play(); setPaused(false); } else { el.pause(); setPaused(true); } }} />
      {paused && <span className="rv-pause" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>}
      <button type="button" className="rv-mute" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? "🔇" : "🔊"}</button>
    </div>
  );
}

/** Ordering panel under a reel: tick products, pick a quantity or type one, review, then send one WhatsApp enquiry. */
function OrderPanel({ r, askHref, find, onSee, onSend }: { r: ReelView; askHref: (t: string) => string; find: (s: string) => Product | undefined; onSee: (p: Product) => void; onSend: (l: OrderLine[]) => void }) {
  const tags = (r.tags ?? []).filter((t) => t.on);
  const [picked, setPicked] = useState<Record<number, boolean>>({}), [qty, setQty] = useState<Record<number, number>>({}), [typed, setTyped] = useState<Record<number, string>>({}), [open, setOpen] = useState(false);
  if (!tags.length) return null;
  const good = (i: number) => !!picked[i] && !!qty[i] && !qtyProblem(tags[i], qty[i]);
  const lines: OrderLine[] = tags.flatMap((t, i) => (good(i) ? [{ tag: t, qty: qty[i] }] : []));
  const bad = tags.filter((_, i) => picked[i] && !good(i)).length;
  const href = askHref(buildReelMessage(r.title, lines, r.waText, typeof window !== "undefined" ? `${location.origin}/#reels` : ""));
  return (
    <div className="ro">
      <button type="button" className="ro-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>Order from this video</span><small>{tags.length} {tags.length === 1 ? "product" : "products"}</small><i aria-hidden="true">{open ? "−" : "+"}</i>
      </button>
      {open && (
        <div className="ro-list">
          {tags.map((t, i) => {
            const on = !!picked[i], p = t.slug ? find(t.slug) : undefined, tv = typed[i] ?? "", prob = on && tv ? qtyProblem(t, Number(tv)) : "";
            return (
              <div className={"ro-item" + (on ? " on" : "")} key={i}>
                <div className="ro-name">
                  <label><input type="checkbox" checked={on} onChange={(e) => { setPicked((x) => ({ ...x, [i]: e.target.checked })); if (e.target.checked && !qty[i]) setQty((x) => ({ ...x, [i]: t.qtys[0] ?? t.min })); }} /> <b>{t.name}</b></label>
                  <small>{t.kind === "plant" ? "Plant" : "Fish"}{t.price ? ` · ${/^\d[\d,.]*$/.test(t.price) ? "₹" + t.price : t.price}` : ""}{t.stock ? ` · ${t.stock}` : ""}</small>
                </div>
                {on && (
                  <div className="ro-q">
                    <div className="ro-chips" role="group" aria-label={`Quantity for ${t.name}`}>
                      {t.qtys.map((n) => <button type="button" key={n} aria-pressed={qty[i] === n && !tv} className={qty[i] === n && !tv ? "on" : ""} onClick={() => { setQty((x) => ({ ...x, [i]: n })); setTyped((x) => ({ ...x, [i]: "" })); }}>{fmtQty(t, n)}</button>)}
                      {t.custom && <input inputMode="numeric" value={tv} placeholder="Other" aria-label={`Other quantity for ${t.name}`} aria-invalid={!!prob} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 4); setTyped((x) => ({ ...x, [i]: v })); setQty((x) => ({ ...x, [i]: v ? Number(v) : t.qtys[0] ?? t.min })); }} />}
                    </div>
                    {prob && <small className="ro-err" role="alert">{prob}</small>}
                    {isPack(t) && good(i) && <small>{qty[i]} × {t.per} = {t.per * qty[i]} {t.kind === "plant" ? "plants" : "fish"}</small>}
                  </div>
                )}
                {p && <button type="button" className="ro-see" onClick={() => onSee(p)}>View details</button>}
              </div>
            );
          })}
          {lines.length > 0 && (
            <div className="ro-sum" aria-live="polite"><b>Your enquiry</b>
              <ul>{lines.map((l, k) => <li key={k}>{l.tag.name}: {fmtQty(l.tag, l.qty)}{isPack(l.tag) ? ` (${l.tag.per * l.qty} ${l.tag.kind === "plant" ? "plants" : "fish"})` : ""}</li>)}</ul>
            </div>
          )}
          <a className={"btn btn-wa" + (lines.length && !bad ? "" : " off")} aria-disabled={!lines.length || !!bad} target="_blank" rel="noreferrer" href={lines.length && !bad ? href : undefined} onClick={(e) => { if (!lines.length || bad) { e.preventDefault(); return; } onSend(lines); }}>{!lines.length ? "Choose a product above" : bad ? "Fix the quantity above" : `Send enquiry on WhatsApp (${lines.length})`}</a>
          <small className="ro-note">This sends an enquiry. We confirm availability and the final price on WhatsApp.</small>
        </div>
      )}
    </div>
  );
}

/** Latest reels: the video plays on the page. Every tagged fish or plant can be picked with a quantity and sent as one WhatsApp enquiry. */
export default function Reels({ reels, find, onOrder, onSee, onTap, askHref, askLabel }: {
  reels: ReelView[]; find: (slug: string) => Product | undefined;
  onOrder: (p: Product) => void; onSee: (p: Product) => void; onTap: () => void;
  askHref: (text: string) => string; askLabel: string; orderHref?: unknown; label?: unknown;
}) {
  if (!reels.length) return null;
  return (
    <section className="reels wrap" id="reels" aria-labelledby="reels-h">
      <div className="sec-head"><h2 id="reels-h">Latest reels</h2><p>Watch our newest videos, pick what you like and send one WhatsApp enquiry.</p></div>
      <div className="reel-row">
        {reels.map((r) => (
          <article className="reel-card" key={r.id}>
            <div className="reel-media">{r.video && <VideoPlayer src={r.video} title={r.title} poster={r.thumb} />}</div>
            {(r.title || r.description) && <div className="reel-txt">{r.title && <b>{r.title}</b>}{r.description && <p>{r.description}</p>}</div>}
            {(r.waOn !== false && (r.tags?.length ?? 0) > 0) ? (
              <OrderPanel r={r} askHref={askHref} find={find} onSee={onSee} onSend={(ls) => { let any = false; ls.forEach((l) => { const p = l.tag.slug ? find(l.tag.slug) : undefined; if (p) { onOrder(p); any = true; } }); if (!any) onTap(); }} />
            ) : r.waOn !== false ? (
              <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={askHref(`Hello Midhula Farm Hut! I saw your reel${r.title ? ` "${r.title}"` : ""} and I would like to enquire about the fish in it.`)} onClick={onTap}>{askLabel}</a>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

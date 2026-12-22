"use client";
import { useEffect, useState } from "react";
import type { PublicUpdate } from "@/lib/updateTypes";

export const vis = (u: Pick<PublicUpdate, "desktop" | "mobile">) => (u.desktop ? "" : " vis-nd") + (u.mobile ? "" : " vis-nm");
const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** One card: poster whole (never cropped), type, title, short text, date. */
export function UpdateCard({ u }: { u: PublicUpdate }) {
  return (
    <a className={"upd-card" + vis(u)} href={`/updates/${u.slug}`}>
      <span className="upd-img">
        {u.images[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={u.images[0]} alt="" loading="lazy" decoding="async" /> : <em>{u.kind === "video" ? "Video" : "Update"}</em>}
        {u.kind === "video" && <span className="upd-play" aria-hidden="true">&#9654;</span>}
      </span>
      <span className="upd-body">
        <small className="upd-type">{u.kind === "video" ? "Video" : "Update"}{u.featured ? " · Featured" : ""}</small>
        <b>{u.title}</b>
        {u.excerpt && <span className="upd-ex">{u.excerpt}</span>}
        <small className="upd-date">{day(u.date)}</small>
        <span className="upd-more">View details &rarr;</span>
      </span>
    </a>
  );
}
export function UpdatesSection({ items }: { items: PublicUpdate[] }) {
  if (!items.length) return null;
  return (
    <section className="updates wrap" id="updates" aria-labelledby="updates-h">
      <div className="sec-head"><div><h2 id="updates-h">Latest updates</h2></div><p>New arrivals, farm news and notices. <a href="/updates">See all</a></p></div>
      <div className="upd-grid">{items.map((u) => <UpdateCard key={u.id} u={u} />)}</div>
    </section>
  );
}
const seen = (k: string) => { try { return sessionStorage.getItem(k) === "1"; } catch { return false; } };
const mark = (k: string) => { try { sessionStorage.setItem(k, "1"); } catch {} };
/** The highest-priority banner post. Closing it hides it for the rest of the visit. */
export function UpdateBanner({ u }: { u?: PublicUpdate }) {
  const [shut, setShut] = useState(true);
  useEffect(() => { if (u) setShut(seen("mfh-ban-" + u.id)); }, [u]);
  if (!u || shut) return null;
  return (
    <div className={"upd-banner" + vis(u)} role="region" aria-label="Announcement">
      <a href={`/updates/${u.slug}`}>{u.images[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={u.images[0]} alt="" />}<span><b>{u.title}</b>{u.excerpt && <small>{u.excerpt}</small>}</span><em>View &rarr;</em></a>
      <button type="button" onClick={() => { mark("mfh-ban-" + u.id); setShut(true); }} aria-label="Close announcement">&times;</button>
    </div>
  );
}
/** One popup per visit, a few seconds after the page opens. Easy to close; never shown again in the same visit. */
export function UpdatePopup({ u }: { u?: PublicUpdate }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!u || seen("mfh-pop-" + u.id)) return;
    const t = setTimeout(() => setOpen(true), 4000); return () => clearTimeout(t);
  }, [u]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const close = () => { if (u) mark("mfh-pop-" + u.id); setOpen(false); };
  if (!u || !open) return null;
  return (
    <div className={"upd-pop" + vis(u)} role="dialog" aria-modal="true" aria-label={u.title} onClick={close}>
      <div className="upd-pop-in" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="upd-pop-x" onClick={close} aria-label="Close">&times;</button>
        {u.images[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={u.images[0]} alt={u.title} />}
        <div><b>{u.title}</b>{u.excerpt && <p>{u.excerpt}</p>}<a className="btn" href={`/updates/${u.slug}`} onClick={close}>View details</a></div>
      </div>
    </div>
  );
}

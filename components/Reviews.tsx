"use client";
import { useEffect, useRef, useState } from "react";
import type { Review } from "@/lib/reviews";
import { browserClient } from "@/lib/supabase/browser";
import { mediaUrl, MAX_IMAGES, MAX_VIDEO_MB } from "@/lib/reviewMedia";

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);
const when = (s: string) => new Date(s).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
const initial = (n: string) => (n.trim()[0] || "?").toUpperCase();

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("x"))), "image/webp", 0.85));
}
async function slot(kind: "image" | "video", ext: string) {
  const r = await fetch("/api/review/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, ext }) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(j.message || "Upload failed");
  return j as { path: string; token: string };
}

function WriteReview({ onClose }: { onClose: () => void }) {
  const [rating, setRating] = useState(5), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const [imgs, setImgs] = useState<File[]>([]), [vid, setVid] = useState<File | null>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => { first.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);

  function pickImages(list: FileList | null) {
    const ok = Array.from(list ?? []).filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (ok.length < (list?.length ?? 0)) setMsg("Only JPG, PNG or WEBP photos can be added.");
    setImgs((p) => [...p, ...ok].slice(0, MAX_IMAGES));
  }
  function pickVideo(f?: File) {
    if (!f) return;
    if (!/^video\/(mp4|webm|quicktime)$/.test(f.type)) { setMsg("Please choose an MP4 video."); return; }
    if (f.size > MAX_VIDEO_MB * 1024 * 1024) { setMsg(`The video is bigger than ${MAX_VIDEO_MB} MB. Please send a shorter one (about 30 seconds).`); return; }
    setVid(f); setMsg("");
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg(imgs.length || vid ? "Uploading your photos and video…" : "Sending…");
    try {
      const paths: string[] = [], sb = browserClient();
      for (const img of imgs) {
        const s = await slot("image", "webp");
        const { error } = await sb.storage.from("review-media").uploadToSignedUrl(s.path, s.token, await shrink(img), { contentType: "image/webp" });
        if (error) throw new Error("A photo could not be uploaded. Please try again."); paths.push(s.path);
      }
      if (vid) {
        const ext = vid.type === "video/webm" ? "webm" : vid.type === "video/quicktime" ? "mov" : "mp4";
        const s = await slot("video", ext);
        const { error } = await sb.storage.from("review-media").uploadToSignedUrl(s.path, s.token, vid, { contentType: vid.type });
        if (error) throw new Error("The video could not be uploaded. Please try again."); paths.push(s.path);
      }
      const r = await fetch("/api/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.get("name"), place: f.get("place"), body: f.get("body"), website: f.get("website"), rating, media: paths }) });
      const j = await r.json().catch(() => ({ ok: false, message: "Something went wrong. Please try again." }));
      if (j.ok) setDone(true); else setMsg(j.message);
    } catch (err) { setMsg(err instanceof Error ? err.message : "Something went wrong. Please try again."); }
    setBusy(false);
  }
  return (
    <div className="rw-back" role="dialog" aria-modal="true" aria-labelledby="rw-h" onClick={onClose}>
      <div className="rw" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lb-x" onClick={onClose} aria-label="Close">&times;</button>
        {done ? (
          <div className="rw-done"><div className="rw-ok" aria-hidden="true">✓</div><h3 id="rw-h">Thank you!</h3><p>Your review will appear on the website after the owner checks it.</p><button type="button" className="btn btn-main" onClick={onClose}>Close</button></div>
        ) : (
          <form onSubmit={submit}>
            <h3 id="rw-h">Write a review</h3>
            <p className="rw-sub">Tell others about the fish you bought. Real experiences only, please.</p>
            <fieldset className="rw-stars"><legend>Your rating</legend>
              {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={n <= rating ? "on" : ""} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={n === rating}>★</button>)}
            </fieldset>
            <div className="rw-row"><label>Your name<input ref={first} name="name" required minLength={2} maxLength={40} autoComplete="given-name" /></label><label>Town (optional)<input name="place" maxLength={40} /></label></div>
            <label>Your review<textarea name="body" required minLength={10} maxLength={600} rows={4} placeholder="What did you buy? How were the fish when they arrived?" /></label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
            <div className="rw-media">
              <label className="rw-add">📷 Add photos (up to {MAX_IMAGES})<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { pickImages(e.target.files); e.target.value = ""; }} /></label>
              <label className="rw-add">🎬 Add a short video<input type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => { pickVideo(e.target.files?.[0]); e.target.value = ""; }} /></label>
            </div>
            {(imgs.length > 0 || vid) && (
              <ul className="rw-files">
                {imgs.map((f, i) => <li key={i}>📷 {f.name.slice(0, 28)} <button type="button" onClick={() => setImgs((p) => p.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>×</button></li>)}
                {vid && <li>🎬 {vid.name.slice(0, 28)} <button type="button" onClick={() => setVid(null)} aria-label="Remove the video">×</button></li>}
              </ul>
            )}
            {msg && <p className="rw-msg" role="status">{msg}</p>}
            <button type="submit" className="btn btn-main" disabled={busy}>{busy ? "Please wait…" : "Send review"}</button>
          </form>
        )}
      </div>
    </div>
  );
}

/** Approved customer reviews with the summary on the left. Visitors can write one (with photos or a video); it shows after the owner approves it. */
/** Approved reviews in a swipeable slider: the centred card is bigger, and it moves on by itself until the visitor touches it. */
function ReviewSlider({ reviews, onZoom }: { reviews: Review[]; onZoom: (u: string) => void }) {
  const track = useRef<HTMLDivElement>(null), hold = useRef(false), [active, setActive] = useState(0), n = reviews.length;
  useEffect(() => {
    const t = track.current; if (!t) return; let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const c = t.getBoundingClientRect(), mid = c.left + c.width / 2; let best = 0, d = 1e9;
      Array.from(t.children).forEach((el, i) => { const r = (el as HTMLElement).getBoundingClientRect(), dd = Math.abs(r.left + r.width / 2 - mid); if (dd < d) { d = dd; best = i; } });
      setActive(best);
    }); };
    t.addEventListener("scroll", on, { passive: true }); on();
    return () => { t.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [n]);
  const go = (i: number) => { const t = track.current, el = t?.children[Math.max(0, Math.min(n - 1, i))] as HTMLElement | undefined; if (t && el) t.scrollTo({ left: el.offsetLeft - (t.clientWidth - el.clientWidth) / 2, behavior: "smooth" }); };
  // moves on by itself every 6 seconds; stops for good once the visitor touches, hovers or focuses it, and never runs for people who prefer less motion
  useEffect(() => {
    if (n < 2 || (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const id = setInterval(() => { if (!hold.current && !document.hidden) go(active + 1 >= n ? 0 : active + 1); }, 6000);
    return () => clearInterval(id);
  });
  return (
    <div className="revs" onPointerEnter={() => { hold.current = true; }} onPointerLeave={() => { hold.current = false; }} onTouchStart={() => { hold.current = true; }} onFocus={() => { hold.current = true; }}>
      <div className={"revs-track" + (n > 1 ? " multi" : "")} ref={track} tabIndex={0} aria-roledescription="carousel" aria-label="Customer reviews">
        {reviews.map((r, i) => (
          <article className={"rev revs-card" + (i === active ? " on" : "")} key={r.id} aria-label={`Review ${i + 1} of ${n}`}>
            <div className="rev-head"><span className="rev-av" aria-hidden="true">{initial(r.name)}</span><div><b>{r.name}{r.place ? <span>, {r.place}</span> : null}</b><small>{when(r.created_at)}</small></div><span className="rev-stars" role="img" aria-label={`${r.rating} out of 5 stars`}>{stars(r.rating)}</span></div>
            <p>{r.body}</p>
            {r.media.length > 0 && (
              <div className="rev-media">
                {r.media.map((m) => m.t === "video"
                  ? <video key={m.p} src={mediaUrl(m.p) + "#t=0.1"} controls preload="metadata" playsInline aria-label={`Video from ${r.name}`} />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <button type="button" key={m.p} onClick={() => onZoom(mediaUrl(m.p))} aria-label={`Open photo from ${r.name}`}><img src={mediaUrl(m.p)} alt={`Photo from ${r.name}`} loading="lazy" decoding="async" /></button>)}
              </div>
            )}
          </article>
        ))}
      </div>
      {n > 1 && (
        <div className="revs-ctl">
          <button type="button" className="rvid-nav" aria-label="Previous review" onClick={() => go(active - 1)} disabled={active <= 0}>‹</button>
          <div className="rvid-dots" aria-hidden="true">{n <= 12 ? reviews.map((r, i) => <i key={r.id} className={i === active ? "on" : ""} />) : <small>{active + 1} / {n}</small>}</div>
          <button type="button" className="rvid-nav" aria-label="Next review" onClick={() => go(active + 1)} disabled={active >= n - 1}>›</button>
        </div>
      )}
    </div>
  );
}

export default function Reviews({ reviews, title = "Reviews" }: { reviews: Review[]; title?: string }) {
  const [write, setWrite] = useState(false), [zoom, setZoom] = useState<string | null>(null);
  useEffect(() => { if (!zoom) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setZoom(null); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [zoom]);
  const n = reviews.length, avg = n ? reviews.reduce((a, r) => a + r.rating, 0) / n : 0;
  return (
    <section className="reviews wrap" id="reviews" aria-labelledby="rev-h">
      <div className="rev-lay">
        <div className="rev-sum">
          <span className="eyebrow">Customers say</span>
          {title && <h2 id="rev-h">{title}</h2>}
          {n > 0 ? (
            <>
              <div className="rev-big"><b>{avg.toFixed(1)}</b><div><span className="rev-stars" role="img" aria-label={`${avg.toFixed(1)} out of 5`}>{stars(Math.round(avg))}</span><small>{n} {n === 1 ? "review" : "reviews"}</small></div></div>
              <div className="rev-bars" aria-hidden="true">{[5, 4, 3, 2, 1].map((s) => { const c = reviews.filter((r) => r.rating === s).length; return <div key={s}><span>{s}★</span><i><u style={{ width: `${(c / n) * 100}%` }} /></i><span>{c}</span></div>; })}</div>
            </>
          ) : <p className="rev-empty">No reviews yet. Bought from us? Be the first to share your experience.</p>}
          <button type="button" className="btn btn-main" onClick={() => setWrite(true)}>Write a review</button>
        </div>
        <div className="rev-col">
          {n > 0 && <ReviewSlider reviews={reviews} onZoom={setZoom} />}
        </div>
      </div>
      {write && <WriteReview onClose={() => setWrite(false)} />}
      {zoom && <div className="offer-lb" role="dialog" aria-modal="true" aria-label="Photo" onClick={() => setZoom(null)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={zoom} alt="Review photo" /><button type="button" className="lb-x" onClick={() => setZoom(null)} aria-label="Close">&times;</button></div>}
    </section>
  );
}

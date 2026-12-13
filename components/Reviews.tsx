"use client";
import { useState } from "react";
import type { Review } from "@/lib/reviews";

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);
const when = (s: string) => new Date(s).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

export default function Reviews({ reviews }: { reviews: Review[] }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.get("name"), place: f.get("place"), body: f.get("body"), website: f.get("website"), rating }) });
      const j = await r.json().catch(() => ({ ok: false, message: "Something went wrong. Please try again." }));
      setMsg({ ok: !!j.ok, text: j.message });
      if (j.ok) { (e.target as HTMLFormElement).reset(); setRating(0); }
    } catch { setMsg({ ok: false, text: "No internet connection. Please try again." }); }
    setBusy(false);
  }

  return (
    <section className="reviews wrap" id="reviews" aria-labelledby="rev-h">
      <div className="sec-head">
        <div>
          <h2 id="rev-h">Customer reviews</h2>
          <p>{reviews.length ? <><b className="rev-avg">{avg.toFixed(1)}</b> <span className="rev-stars" aria-hidden="true">{stars(Math.round(avg))}</span> from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</> : "No reviews yet. Bought from us? Be the first to share your experience."}</p>
        </div>
        <button type="button" className="btn btn-main" onClick={() => setOpen((v) => !v)} aria-expanded={open}>{open ? "Close" : "Write a review"}</button>
      </div>
      <p className="rev-note">Every review is written by a real customer and checked by the owner before it is shown. We never write or edit reviews ourselves.</p>

      {open && (
        <form className="rev-form" onSubmit={submit}>
          <label>Your name<input name="name" required minLength={2} maxLength={40} autoComplete="name" /></label>
          <label>Town or city (optional)<input name="place" maxLength={40} /></label>
          <fieldset className="rev-pick"><legend>Your rating</legend>
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={"star" + (n <= rating ? " on" : "")} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={n === rating}>★</button>)}
          </fieldset>
          <label>Your experience<textarea name="body" required minLength={10} maxLength={600} rows={4} placeholder="What did you buy? How were the fish and the packing?" /></label>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
          <button type="submit" className="btn btn-main" disabled={busy || !rating}>{busy ? "Sending…" : "Send review"}</button>
          {!rating && <small className="rev-hint">Tap a star to rate.</small>}
          {msg && <p role="status" className={msg.ok ? "rev-ok" : "rev-err"}>{msg.text}</p>}
        </form>
      )}

      <div className="rev-list">
        {reviews.map((r) => (
          <article className="rev" key={r.id}>
            <div className="rev-top"><span className="rev-stars" role="img" aria-label={`${r.rating} out of 5 stars`}>{stars(r.rating)}</span><small>{when(r.created_at)}</small></div>
            <p>{r.body}</p>
            <b>{r.name}{r.place ? <span>, {r.place}</span> : null}</b>
          </article>
        ))}
      </div>
    </section>
  );
}

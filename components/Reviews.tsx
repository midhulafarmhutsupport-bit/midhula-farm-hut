import type { Review } from "@/lib/reviews";

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);
const when = (s: string) => new Date(s).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

/** Customer reviews that the owner has approved. Visitors cannot post here; the section is hidden when there are none. */
export default function Reviews({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) return null;
  const avg = reviews.reduce((a, r) => a + r.rating, 0) / reviews.length;
  return (
    <section className="reviews wrap" id="reviews" aria-labelledby="rev-h">
      <div className="sec-head">
        <div>
          <h2 id="rev-h">Customer reviews</h2>
          <p><b className="rev-avg">{avg.toFixed(1)}</b> <span className="rev-stars" aria-hidden="true">{stars(Math.round(avg))}</span> from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</p>
        </div>
      </div>
      <div className="rev-list">
        {reviews.map((r) => (
          <article className="rev" key={r.id}>
            <div className="rev-top"><span className="rev-stars" role="img" aria-label={`${r.rating} out of 5 stars`}>{stars(r.rating)}</span><small>{when(r.created_at)}</small></div>
            <p>{r.body}</p>
            <b>{r.name}{r.place ? <span>, {r.place}</span> : null}</b>
            {r.source && r.source !== "website" && <small className="rev-src">Shared with us on {r.source === "in person" ? "a visit to the farm" : r.source[0].toUpperCase() + r.source.slice(1)}</small>}
          </article>
        ))}
      </div>
    </section>
  );
}

import type { BlogPost } from "@/lib/editorial";
export default function BlogPreview({ posts }: { posts: BlogPost[] }) {
 if (!posts.length) return null;
 return <section className="editorial wrap" aria-labelledby="blog-title">
  <div className="sec-head"><div><h2 id="blog-title">From the fishkeeping journal</h2><p>Care tips, beginner guides and farm stories.</p></div><a className="btn btn-ghost" href="/blog">All articles ↗</a></div>
  <div className="blog-grid">{posts.map(p=><article className="blog-card" key={p.id}>{p.cover_image && <img src={p.cover_image} alt="" loading="lazy" />}<div><small>{p.published_at ? new Date(p.published_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}) : "Midhula Farm Hut"}</small><h3><a href={`/blog/${p.slug}`}>{p.title}</a></h3><p>{p.excerpt}</p><a href={`/blog/${p.slug}`}>Read article →</a></div></article>)}</div>
 </section>;
}

import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedBlogs } from "@/lib/blog";
export const revalidate = 60;
export const metadata: Metadata = { title: "Fish Care Blog | Midhula Farm Hut", description: "Practical ornamental fish care, feeding, aquarium setup and beginner guides from Midhula Farm Hut." };
export default async function BlogIndex() {
  const posts = await getPublishedBlogs();
  return <main className="wrap blog-page">
    <header className="blog-head"><Link href="/" className="pd-back">← Midhula Farm Hut</Link><p className="eyebrow">Learn · Care · Explore</p><h1>Fish Care <span className="grad">Journal.</span></h1><p className="lead">Helpful guides for healthier fish and happier aquariums.</p></header>
    {posts.length ? <div className="blog-grid">{posts.map(p => <article className="blog-card" key={p.id}>
      {p.cover_image ? <img src={p.cover_image} alt="" loading="lazy"/> : <div className="blog-placeholder">🐠</div>}
      <div className="blog-card-body"><span className="blog-category">{p.category}</span><h2><Link href={"/blog/"+p.slug}>{p.title}</Link></h2><p>{p.excerpt}</p><Link className="blog-read" href={"/blog/"+p.slug}>Read article →</Link></div>
    </article>)}</div> : <div className="blog-empty"><h2>New fish-care guides are on the way.</h2><p>Visit our catalogue while we prepare the first articles.</p><Link className="btn btn-main" href="/#shop">Explore fish</Link></div>}
  </main>;
}

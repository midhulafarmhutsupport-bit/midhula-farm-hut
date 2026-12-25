import type { Metadata } from "next";
import { publicPosts, coverUrl, postDate, readMins } from "@/lib/blog";
import { siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";

export const revalidate = 60;
export const metadata: Metadata = { title: "Blog | Midhula Farm Hut", description: "Care guides, aquarium setup tips, new arrivals and farm updates from Midhula Farm Hut.", alternates: { canonical: "/blog" } };

export default async function BlogIndex() {
  const [posts, theme] = await Promise.all([publicPosts(), siteTheme()]);
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      <header className="pd-head wrap"><a className="pd-back" href="/">&larr; Midhula Farm Hut</a></header>
      <main className="wrap pd-main blog-main">
        <h1>Blog</h1>
        <p className="blog-lead">Care guides, aquarium setup tips, new arrivals and farm updates.</p>
        {posts.length === 0 ? <p className="blog-empty">No posts yet. Please check back soon.</p> : (
          <div className="blog-grid">
            {posts.map((p) => (
              <a key={p.id} className="blog-card" href={`/blog/${p.slug}`}>
                <span className="blog-img">{coverUrl(p.cover_path) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={coverUrl(p.cover_path)!} alt="" loading="lazy" /> : null}</span>
                <span className="blog-body">
                  {p.category && <small className="blog-cat">{p.category}</small>}
                  <b>{p.title}</b>
                  {p.excerpt && <span className="blog-ex">{p.excerpt}</span>}
                  <small className="blog-meta">{postDate(p.published_at)} · {readMins(p.body)} min read</small>
                  <span className="blog-more">Read more &rarr;</span>
                </span>
              </a>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

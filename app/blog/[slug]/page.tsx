import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPost, publicPosts, coverUrl, postDate, readMins } from "@/lib/blog";
import { siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";
import RichText from "@/components/RichText";

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata(props: P): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getPost(slug);
  if (!p) return {};
  const desc = p.seo_description || p.excerpt || p.body.replace(/[#\-\n]+/g, " ").slice(0, 155);
  const img = coverUrl(p.cover_path);
  return { title: `${p.seo_title || p.title} | Midhula Farm Hut`, description: desc, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { title: p.seo_title || p.title, description: desc, type: "article", ...(img ? { images: [img] } : {}) } };
}

export default async function Post(props: P) {
  const { slug } = await props.params;
  const [p, theme, all] = await Promise.all([getPost(slug), siteTheme(), publicPosts(4)]);
  if (!p) notFound();
  const img = coverUrl(p.cover_path), more = all.filter((x) => x.id !== p.id).slice(0, 3);
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      <header className="pd-head wrap"><a className="pd-back" href="/blog">&larr; All posts</a></header>
      <main className="wrap pd-main blog-post">
        {p.category && <small className="blog-cat">{p.category}</small>}
        <h1>{p.title}</h1>
        <p className="blog-meta">{postDate(p.published_at)} · {readMins(p.body)} min read</p>
        {img && /* eslint-disable-next-line @next/next/no-img-element */ <img className="blog-cover" src={img} alt="" />}
        <article className="pd-body"><RichText text={p.body} /></article>
        {p.tags.length > 0 && <p className="blog-tags">{p.tags.map((t) => <span key={t}>#{t}</span>)}</p>}
        {more.length > 0 && <aside className="blog-more-posts"><h2>More from the blog</h2><ul>{more.map((x) => <li key={x.id}><a href={`/blog/${x.slug}`}>{x.title}</a></li>)}</ul></aside>}
      </main>
    </div>
  );
}

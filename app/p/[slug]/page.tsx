import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, publicPages, siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";
import RichText from "@/components/RichText";

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata(props: P): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getPage(slug);
  return p ? { title: `${p.title} | Midhula Farm Hut`, description: p.body.replace(/[#\-\n]+/g, " ").slice(0, 150), alternates: { canonical: `/p/${p.slug}` } } : {};
}

export default async function Page(props: P) {
  const { slug } = await props.params;
  const [p, all, theme] = await Promise.all([getPage(slug), publicPages(), siteTheme()]);
  if (!p) notFound();
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      <header className="pd-head wrap"><a className="pd-back" href="/">&larr; Midhula Farm Hut</a></header>
      <main className="wrap pd-main">
        <h1>{p.title}</h1>
        <article className="pd-body"><RichText text={p.body} /></article>
      </main>
      <footer className="wrap pd-foot">
        <nav aria-label="Pages">{all.filter((x) => x.in_footer || x.slug === p.slug).map((x) => <a key={x.slug} href={`/p/${x.slug}`} aria-current={x.slug === p.slug ? "page" : undefined}>{x.title}</a>)}</nav>
        <p>&copy; Midhula Farm Hut &middot; Nooluvally, Thrissur, Kerala</p>
      </footer>
    </div>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, publicPages } from "@/lib/pages";
import RichText from "@/components/RichText";

export const revalidate = 60;
type P = { params: { slug: string } };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPage(params.slug);
  return p ? { title: `${p.title} | Midhula Farm Hut`, description: p.body.replace(/[#\-\n]+/g, " ").slice(0, 150) } : {};
}

export default async function Page({ params }: P) {
  const [p, all] = await Promise.all([getPage(params.slug), publicPages()]);
  if (!p) notFound();
  return (
    <div className="page-doc">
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

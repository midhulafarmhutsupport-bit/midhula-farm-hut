import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUpdate } from "@/lib/updates";
import { getContent } from "@/lib/content";
import { siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";
import RichText from "@/components/RichText";
import UpdateActions from "@/components/UpdateActions";

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata(props: P): Promise<Metadata> {
  const u = await getUpdate((await props.params).slug);
  if (!u) return {};
  const desc = u.excerpt || u.body.replace(/[#\-\n]+/g, " ").slice(0, 155);
  return { title: `${u.title} | Midhula Farm Hut`, description: desc, alternates: { canonical: `/updates/${u.slug}` }, openGraph: { title: u.title, description: desc, ...(u.images[0] ? { images: [u.images[0]] } : {}) } };
}
export default async function UpdatePage(props: P) {
  const { slug } = await props.params;
  const [u, theme, { settings }] = await Promise.all([getUpdate(slug), siteTheme(), getContent()]);
  if (!u) notFound();
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      <header className="pd-head wrap"><a className="pd-back" href="/updates">&larr; All updates</a></header>
      <main className="wrap pd-main upd-detail">
        <small className="upd-type">{u.kind === "video" ? "Video" : "Update"} · {new Date(u.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</small>
        <h1>{u.title}</h1>
        {u.excerpt && <p className="blog-lead">{u.excerpt}</p>}
        {u.video && /* eslint-disable-next-line jsx-a11y/media-has-caption */ <video className="upd-video" src={u.video} poster={u.images[0]} controls playsInline preload="metadata" />}
        {u.images.length > 0 && <div className="upd-gal">{u.images.map((src, i) => <a key={src} href={src} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt={`${u.title}, picture ${i + 1}`} loading={i ? "lazy" : "eager"} /></a>)}</div>}
        {u.body && <RichText text={u.body} />}
        <UpdateActions title={u.title} slug={u.slug} whatsapp={settings.whatsapp} product={u.productSlug} label={u.linkLabel} kind={u.linkKind} url={u.linkUrl} />
      </main>
    </div>
  );
}

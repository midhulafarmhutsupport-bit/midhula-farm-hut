import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { slugify } from "@/lib/data";
import { liveOffers } from "@/lib/offers";
import { getContent } from "@/lib/content";
import { siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";
import UpdateActions from "@/components/UpdateActions";

export const revalidate = 60;
type P = { params: Promise<{ id: string }> };
const find = async (id: string) => (/^[0-9a-f-]{36}$/.test(id) ? (await liveOffers()).offers.find((o) => o.id === id) ?? null : null);
export async function generateMetadata(props: P): Promise<Metadata> {
  const o = await find((await props.params).id);
  if (!o) return {};
  return { title: `${o.title} | Midhula Farm Hut`, description: o.body || o.details.slice(0, 155), alternates: { canonical: `/offers/${o.id}` }, openGraph: { title: o.title, description: o.body, ...(o.image ? { images: [o.image] } : {}) } };
}
/** An offer's own page: only a live offer (switched on, inside its dates, not a draft) can be opened. */
export default async function OfferPage(props: P) {
  const { id } = await props.params;
  const [o, theme, { settings, products }] = await Promise.all([find(id), siteTheme(), getContent()]);
  if (!o) notFound();
  const names = o.slugs.map((sl) => products.find((p) => (p.slug ?? slugify(p.name)) === sl)?.name).filter(Boolean);
  const msg = `Hello Midhula Farm Hut, I am interested in the ${o.title}.${names.length ? " Products: " + names.join(", ") + "." : ""}${o.price ? " Offer price: " + o.price + "." : ""} Please confirm availability and delivery details.`;
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      <header className="pd-head wrap"><a className="pd-back" href="/#offers">&larr; All offers</a></header>
      <main className="wrap pd-main upd-detail">
        <small className="upd-type">{o.badge || "Offer"}</small>
        <h1>{o.title}</h1>
        {o.body && <p className="blog-lead">{o.body}</p>}
        {o.video && /* eslint-disable-next-line jsx-a11y/media-has-caption */ <video className="upd-video" src={o.video} poster={o.image ?? undefined} controls playsInline preload="metadata" />}
        {o.image && !o.video && /* eslint-disable-next-line @next/next/no-img-element */ <img src={o.image} alt={o.title} style={{ width: "100%", height: "auto", borderRadius: 12 }} />}
        {(o.price || o.original) && <p><b style={{ fontSize: 28 }}>{o.price}</b> {o.original && <s style={{ opacity: .6 }}>{o.original}</s>}</p>}
        {o.details && <p style={{ whiteSpace: "pre-line" }}>{o.details}</p>}
        {names.length > 0 && <p><b>Included:</b> {names.join(", ")}</p>}
        <UpdateActions title={o.title} slug={o.id} whatsapp={settings.whatsapp} product={null} label="Order on WhatsApp" kind="whatsapp" url={null} path="offers" offerId={o.id} message={msg} />
      </main>
    </div>
  );
}

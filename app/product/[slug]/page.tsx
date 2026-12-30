import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent } from "@/lib/content";
import { loadGallery, loadPhotos } from "@/lib/photos";
import { siteTheme } from "@/lib/pages";
import { productAlt, productDescription, productSlug, productTitle } from "@/lib/seo";
import { WHATSAPP, type Product } from "@/lib/data";
import SiteTheme from "@/components/SiteTheme";

export const revalidate = 60;
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app";
type P = { params: Promise<{ slug: string }> };

async function find(slug: string) {
  const c = await getContent();
  const p = c.products.find((x) => productSlug(x) === slug);
  return p ? { p, whatsapp: c.settings.whatsapp || WHATSAPP } : null;
}
const abs = (u: string) => (u.startsWith("http") ? u : SITE + (u.startsWith("/") ? u : "/" + u));
function images(p: Product): string[] {
  const s = productSlug(p), g = loadGallery()[s] ?? [], ph = loadPhotos()[s];
  const list = p.imgs?.length ? p.imgs : p.img ? [p.img] : g.length ? g : ph ? [ph.src] : [];
  return list.slice(0, 6);
}

export async function generateMetadata(props: P): Promise<Metadata> {
  const f = await find((await props.params).slug);
  if (!f) return { title: "Product not found | Midhula Farm Hut", robots: { index: false } };
  const { p } = f, img = images(p)[0], title = productTitle(p), desc = productDescription(p), url = "/product/" + productSlug(p);
  return { title, description: desc, alternates: { canonical: url }, openGraph: { title, description: desc, type: "website", url, ...(img ? { images: [abs(img)] } : {}) }, twitter: { card: img ? "summary_large_image" : "summary", title, description: desc } };
}

export default async function ProductPage(props: P) {
  const slug = (await props.params).slug;
  const [f, theme] = await Promise.all([find(slug), siteTheme()]);
  if (!f) notFound();
  const { p, whatsapp } = f, imgs = images(p), url = `${SITE}/product/${productSlug(p)}`;
  const price = p.price && p.price > 0 ? (p.offer && p.offer > 0 && p.offer < p.price ? p.offer : p.price) : 0;
  const msg = `Hi Midhula Farm Hut, I am interested in ${p.name}.`;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: productDescription(p), category: p.cat, url,
    ...(imgs.length ? { image: imgs.map(abs) } : {}), ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(price ? { offers: { "@type": "Offer", url, priceCurrency: "INR", price, seller: { "@type": "Organization", name: "Midhula Farm Hut" }, ...(p.avail === "in_stock" ? { availability: "https://schema.org/InStock" } : p.avail === "out_of_stock" ? { availability: "https://schema.org/OutOfStock" } : {}) } } : {}),
  };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Midhula Farm Hut", item: SITE }, { "@type": "ListItem", position: 2, name: "Catalogue", item: SITE + "/#shop" }, { "@type": "ListItem", position: 3, name: p.name, item: url }] };
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <header className="pd-head wrap"><a className="pd-back" href="/#shop">&larr; Full catalogue</a></header>
      <main className="wrap pd-main">
        <small className="blog-cat">{p.cat}</small>
        <h1>{p.name}</h1>
        <p className="blog-meta">{price ? `\u20b9${price}` : "Ask the price on WhatsApp"}{p.pack ? ` \u00b7 Size: ${p.pack}` : ""}</p>
        {imgs[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img className="blog-cover" src={imgs[0]} alt={productAlt(p)} width={720} loading="eager" style={{ maxWidth: "100%", height: "auto", borderRadius: 16 }} />}
        <article className="pd-body">
          {p.desc && <p>{p.desc}</p>}
          {p.specs && <p>{p.specs}</p>}
          <p><a className="btn btn-wa" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">Order on WhatsApp</a></p>
        </article>
        {imgs.length > 1 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>{imgs.slice(1).map((src, i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={src} src={src} alt={`${productAlt(p)}, photo ${i + 2}`} loading="lazy" style={{ width: "100%", borderRadius: 12 }} />)}</div>}
      </main>
    </div>
  );
}

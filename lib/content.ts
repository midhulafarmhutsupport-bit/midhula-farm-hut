import { builtinSrc } from "./tanks";
import "server-only";
import { CATEGORIES, PRODUCTS, slugify, type Avail, type Category, type Product, type Variant } from "./data";
import { SETTINGS, type Settings } from "./settings";
import { cleanTicker } from "./tickerStyle";
import { cleanLive } from "./liveStyle";
import { cleanTheme } from "./theme";
import { serviceClient } from "./supabase/service";
import { imageUrl } from "./supabase/env";
import { offerImageUrl } from "./offerTypes";
import { cleanHero } from "./hero";
import { cleanSections } from "./sections";
import { cleanSocial } from "./socialCfg";
import { cleanAquarium } from "./aquarium";
import { cleanCollections } from "./homeCollections";
import { cleanHeadings } from "./headings";

type Row = {
  slug: string; is_custom: boolean; name: string | null; cat: string | null; price: number | null; offer_price: number | null;
  cutout_path?: string | null; cutout_left?: boolean | null;
  show_price: boolean | null; pricing_mode?: string | null; sold_as?: string | null; qty_options?: unknown; qty_custom?: boolean | null; variants?: unknown; stock: number | null; availability: Avail; published: boolean; description: string | null;
  image_path: string | null; card_only?: boolean | null; created_at?: string | null; arrival_at?: string | null; mix_slugs?: string[] | null; seo_title?: string | null; seo_description?: string | null; sort_order: number; brand?: string | null; pack_size?: string | null; specs?: string | null;
};
type SRow = { headings?: unknown; home_collections?: unknown; ticker_style?: unknown; theme?: unknown; whatsapp: string; message_template: string; order_button_text: string; show_prices: boolean; enquiry_only: boolean; floating_whatsapp: boolean; announcement: string | null; show_reels?: boolean; show_reviews?: boolean; show_follow?: boolean; show_how?: boolean; show_ticker?: boolean; show_offers?: boolean; youtube_url?: string | null; show_blog?: boolean; live_style?: unknown; social?: unknown; aquarium?: unknown; hero?: unknown; page_sections?: unknown; tank_bg?: string | null; card_bg?: string | null; tank_bg_cards?: boolean | null; hidden_media?: unknown; tank_bgs?: unknown };

export type Content = { products: Product[]; settings: Settings; categories: Category[]; live: boolean };
const DEFAULT_ART = { t: "guppy", a: "#9fd3ff", b: "#2f7bff", c: "#bfe3ff", p: "solid" };

const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));

// Public site content: the catalogue in the code, adjusted by the admin panel's database when it is connected.
// Any failure falls back to the code catalogue, so the website never goes blank.
export async function getContent(): Promise<Content> {
  const fallback: Content = { products: PRODUCTS, settings: SETTINGS, categories: CATEGORIES, live: false };
  const db = serviceClient();
  if (!db) return fallback;
  try {
    const [pr, st, ct, ph] = await Promise.all([db.from("products").select("*"), db.from("settings").select("*").eq("id", 1).maybeSingle(), db.from("categories").select("*").order("sort_order").order("created_at"), db.from("product_photos").select("slug,path").order("sort_order").order("created_at")]);
    if (pr.error || st.error) return fallback;
    const categories: Category[] = [...CATEGORIES, ...((ct.data ?? []) as { key: string; label: string; blurb: string | null }[]).map((c) => ({ key: c.key, label: c.label, blurb: c.blurb ?? "" }))];
    VALID_CATS = new Set(categories.map((c) => c.key));
    const rows = new Map((pr.data as Row[]).map((r) => [r.slug, r]));
    const used = new Set<string>();
    const out: Product[] = [];
    for (const base of PRODUCTS) {
      const slug = slugify(base.name);
      const r = rows.get(slug);
      if (!r) { out.push({ ...base, slug }); continue; }
      used.add(slug);
      if (!r.published) continue;
      out.push(apply({ ...base, slug }, r));
    }
    const custom = (pr.data as Row[]).filter((r) => r.is_custom && r.published && !used.has(r.slug) && r.name && r.cat && categories.some((c) => c.key === r.cat));
    for (const r of custom) {
      const like = PRODUCTS.find((p) => p.cat === r.cat);
      out.push(apply({ name: r.name!, cat: r.cat!, art: like ? like.art : DEFAULT_ART, slug: r.slug }, r));
    }
    // a mixed pack: the fish the owner ticked decide which pictures it shows (a mix of its own overrides a built-in one)
    for (let i = 0; i < out.length; i++) {
      const ms = rows.get(out[i].slug!)?.mix_slugs;
      if (!Array.isArray(ms) || !ms.length) continue;
      const names = ms.map((sl) => out.find((x) => x.slug === sl && !x.mix))?.map((x) => x?.name).filter((x): x is string => !!x);
      if (names.length) out[i] = { ...out[i], mix: names };
    }
    const photoMap = new Map<string, string[]>();
    for (const r of (ph.data ?? []) as { slug: string; path: string }[]) { const u = imageUrl(r.path); if (u) photoMap.set(r.slug, [...(photoMap.get(r.slug) ?? []), u]); }
    for (let i = 0; i < out.length; i++) { const imgs = photoMap.get(out[i].slug!); if (imgs?.length) out[i] = { ...out[i], imgs, img: imgs[0] }; }
    const hideM = cleanHidden((st.data as SRow | null)?.hidden_media);
    for (let i = 0; i < out.length; i++) {
      const h = hideM[out[i].slug!]; if (!h?.length) continue;
      const left = (out[i].imgs ?? []).filter((x) => !h.includes(x));
      const first = out[i].img && !h.includes(out[i].img!) ? out[i].img : left[0];
      out[i] = { ...out[i], img: first, imgs: left.length ? left : undefined };
    }
    const s = st.data as SRow | null;
    const settings: Settings = s ? {
      showPrices: s.show_prices, enquiryOnly: s.enquiry_only, floatingWhatsApp: s.floating_whatsapp, whatsapp: s.whatsapp,
      template: s.message_template, buttonText: s.order_button_text, announcement: s.announcement,
      social: cleanSocial(s.social, s.youtube_url), aquarium: cleanAquarium(s.aquarium), collections: cleanCollections(s.home_collections), headings: cleanHeadings(s.headings), hero: cleanHero(s.hero), sections: cleanSections(s.page_sections), tankBg: builtinSrc(s.tank_bg) ?? offerImageUrl(s.tank_bg), cardBg: builtinSrc(s.card_bg) ?? offerImageUrl(s.card_bg), tankBgCards: s.tank_bg_cards ?? true, hiddenMedia: cleanHidden(s.hidden_media), tankBgs: (Array.isArray(s.tank_bgs) ? s.tank_bgs : []).filter((x): x is string => typeof x === "string" && /^tank-[a-f0-9]{32}\.webp$/.test(x)).map((x) => offerImageUrl(x)).filter((x): x is string => !!x).slice(0, 6), showReels: s.show_reels ?? true, showReviews: s.show_reviews ?? true, showFollow: s.show_follow ?? true, showHow: s.show_how ?? true, showTicker: s.show_ticker ?? true, showOffers: s.show_offers ?? true, tickerStyle: cleanTicker(s.ticker_style), youtubeUrl: /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(s.youtube_url ?? "") ? s.youtube_url! : SETTINGS.youtubeUrl, showBlog: s.show_blog ?? true, liveStyle: cleanLive(s.live_style), theme: cleanTheme(s.theme),
    } : SETTINGS;
    return { products: out, settings, categories, live: true };
  } catch {
    return fallback;
  }
}

export function cleanVariants(v: unknown): Variant[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 12).flatMap((x) => {
    const o = x as { name?: unknown; price?: unknown; avail?: unknown };
    const name = typeof o?.name === "string" ? o.name.trim().slice(0, 40) : "";
    if (!name) return [];
    const pr = Number(o.price);
    return [{ name, price: o.price != null && o.price !== "" && Number.isFinite(pr) && pr > 0 ? pr : undefined, avail: o.avail === "out_of_stock" ? "out_of_stock" as const : "in_stock" as const }];
  });
}
let VALID_CATS = new Set<string>();
function apply(p: Product, r: Row): Product {
  if (r.name && r.name.trim()) p = { ...p, name: r.name.trim().slice(0, 80) }; // the owner can rename a product; its slug (and so its photos, offers and links) stays the same
  const mode = r.pricing_mode === "fixed" || r.pricing_mode === "variants" ? r.pricing_mode : "ask";
  const variants = mode === "variants" ? cleanVariants(r.variants) : [];
  const price = mode === "fixed" ? num(r.price) : undefined;
  const hide = r.show_price === false;
  return {
    ...p,
    sold: r.sold_as === "piece" || r.sold_as === "pair" || r.sold_as === "pack" ? r.sold_as : undefined,
    qtys: (Array.isArray(r.qty_options) ? r.qty_options : []).map((n) => Math.round(Number(n))).filter((n) => n >= 1 && n <= 999).slice(0, 8),
    qtyCustom: r.qty_custom !== false,
    mode: mode === "variants" && !variants.length ? "ask" : mode,
    variants: hide ? [] : variants,
    price: hide ? undefined : price,
    offer: hide || mode !== "fixed" ? undefined : num(r.offer_price),
    avail: r.availability,
    left: r.availability === "few_left" && r.stock && r.stock > 0 ? r.stock : undefined,
    desc: r.description || undefined,
    added: r.is_custom && r.created_at ? r.created_at : undefined, arrivalAt: r.arrival_at || undefined, seoTitle: r.seo_title || undefined, seoDesc: r.seo_description || undefined,
    cardOnly: r.card_only === true || undefined, brand: r.brand || undefined, pack: r.pack_size || undefined, specs: r.specs || undefined,
    cat: r.cat && VALID_CATS.has(r.cat) ? r.cat : p.cat,
    img: imageUrl(r.image_path) ?? p.img,
    cutout: offerImageUrl(r.cutout_path) ?? undefined, cutoutLeft: !!r.cutout_left,
  };
}

/** {slug: [photo paths the owner hid]} with every value checked, so a bad row can never break the page. */
export function cleanHidden(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (raw && typeof raw === "object") for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k) || !Array.isArray(v)) continue;
    const l = v.filter((x): x is string => typeof x === "string" && /^\/(photos|gallery|plants|food|accessories|extra)\/[A-Za-z0-9._-]{1,100}$/.test(x)).slice(0, 12);
    if (l.length) out[k] = l;
  }
  return out;
}

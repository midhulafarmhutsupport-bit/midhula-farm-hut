import "server-only";
import { CATEGORIES, PRODUCTS, slugify, type Avail, type Product } from "./data";
import { SETTINGS, type Settings } from "./settings";
import { serviceClient } from "./supabase/service";
import { imageUrl } from "./supabase/env";

type Row = {
  slug: string; is_custom: boolean; name: string | null; cat: string | null; price: number | null; offer_price: number | null;
  show_price: boolean | null; stock: number | null; availability: Avail; published: boolean; description: string | null;
  image_path: string | null; sort_order: number;
};
type SRow = { whatsapp: string; message_template: string; order_button_text: string; show_prices: boolean; enquiry_only: boolean; floating_whatsapp: boolean; announcement: string | null };

export type Content = { products: Product[]; settings: Settings; live: boolean };

const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));

// Public site content: the catalogue in the code, adjusted by the admin panel's database when it is connected.
// Any failure falls back to the code catalogue, so the website never goes blank.
export async function getContent(): Promise<Content> {
  const fallback: Content = { products: PRODUCTS, settings: SETTINGS, live: false };
  const db = serviceClient();
  if (!db) return fallback;
  try {
    const [pr, st] = await Promise.all([db.from("products").select("*"), db.from("settings").select("*").eq("id", 1).maybeSingle()]);
    if (pr.error || st.error) return fallback;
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
    const custom = (pr.data as Row[]).filter((r) => r.is_custom && r.published && !used.has(r.slug) && r.name && r.cat && CATEGORIES.some((c) => c.key === r.cat));
    for (const r of custom) {
      const like = PRODUCTS.find((p) => p.cat === r.cat)!;
      out.push(apply({ name: r.name!, cat: r.cat!, art: like.art, slug: r.slug }, r));
    }
    const s = st.data as SRow | null;
    const settings: Settings = s ? {
      showPrices: s.show_prices, enquiryOnly: s.enquiry_only, floatingWhatsApp: s.floating_whatsapp, whatsapp: s.whatsapp,
      template: s.message_template, buttonText: s.order_button_text, announcement: s.announcement,
    } : SETTINGS;
    return { products: out, settings, live: true };
  } catch {
    return fallback;
  }
}

function apply(p: Product, r: Row): Product {
  const price = num(r.price) ?? p.price;
  const hide = r.show_price === false;
  return {
    ...p,
    price: hide ? undefined : price,
    offer: hide ? undefined : num(r.offer_price),
    avail: r.availability,
    left: r.availability === "few_left" && r.stock && r.stock > 0 ? r.stock : undefined,
    desc: r.description || undefined,
    img: imageUrl(r.image_path),
  };
}

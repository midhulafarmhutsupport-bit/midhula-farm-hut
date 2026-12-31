import { PRODUCTS, slugify } from "@/lib/data";
import { loadPhotos } from "@/lib/photos";

type R = { slug: string; is_custom: boolean; deleted?: boolean | null; mix_slugs?: string[] | null; published: boolean; cutout_path?: string | null; image_path?: string | null };
/** Which products are missing something that makes the website look bare. Real data only: nothing is estimated. */
export function productHealth(rows: R[], photoSlugs: Set<string>) {
  const by = new Map(rows.map((r) => [r.slug, r])), cuts = loadPhotos();
  const out = { cutout: [] as string[], photo: [] as string[], hidden: [] as string[] };
  const all = [
    ...PRODUCTS.filter((p) => !p.mix && !by.get(slugify(p.name))?.mix_slugs?.length).map((p) => ({ slug: slugify(p.name), builtIn: !!(p.img || p.imgs?.length) })), // a mix shows its own fish, so it never needs a picture
    ...rows.filter((r) => r.is_custom && !r.mix_slugs?.length).map((r) => ({ slug: r.slug, builtIn: false })),
  ];
  for (const { slug, builtIn } of all) {
    const r = by.get(slug); if (r?.deleted) continue;
    const hasCut = !!(cuts[slug] || r?.cutout_path);
    if (r && !r.published) out.hidden.push(slug);
    if (!hasCut) out.cutout.push(slug);
    if (!(hasCut || builtIn || r?.image_path || photoSlugs.has(slug))) out.photo.push(slug);
  }
  return out;
}

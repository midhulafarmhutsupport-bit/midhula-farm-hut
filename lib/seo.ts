import { kindOf, KIND_NAME } from "./kind";
import { slugify, type Product } from "./data";

export const productSlug = (p: Product) => p.slug ?? slugify(p.name);
const NOUN = { fish: "ornamental fish", plant: "live aquarium plant", food: "fish food", gear: "aquarium accessory" } as const;
/** Picture description: names the item and the farm, nothing invented. */
export const productAlt = (p: Product) => `${p.name} (${p.cat}), ${NOUN[kindOf(p.cat)]} from Midhula Farm Hut, Thrissur, Kerala`;
export const productTitle = (p: Product) => p.seoTitle?.trim() || `${p.name} ${KIND_NAME[kindOf(p.cat)] === "Fish" ? "ornamental fish" : NOUN[kindOf(p.cat)]} in Thrissur, Kerala | Midhula Farm Hut`;
export function productDescription(p: Product): string {
  if (p.seoDesc?.trim()) return p.seoDesc.replace(/\s+/g, " ").trim().slice(0, 300);
  const own = (p.desc || "").replace(/\s+/g, " ").trim();
  const price = p.price && p.price > 0 ? ` Price from \u20b9${p.offer && p.offer > 0 && p.offer < p.price ? p.offer : p.price}.` : " Ask the price on WhatsApp.";
  const base = `${p.name} (${p.cat}), ${NOUN[kindOf(p.cat)]} from Midhula Farm Hut, Nooluvally, Thrissur.`;
  return (own ? `${base} ${own}` : `${base}${price} Order on WhatsApp.`).slice(0, 300);
}

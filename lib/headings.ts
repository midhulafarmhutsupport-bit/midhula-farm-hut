/** Section headings of the home page that the owner can rename in Admin, Home text. Empty = the original wording. */
export type HeadingKey = "offers" | "cats" | "shop" | "follow" | "how" | "why" | "gd" | "blog" | "faq" | "reviews";
export type Heading = { title: string; sub: string; hideTitle: boolean; off: boolean };
export type Headings = Partial<Record<HeadingKey, Partial<Heading>>>;

export const HEADING_DEFS: { key: HeadingKey; label: string; title: string; sub?: string; subNote?: string }[] = [
  { key: "offers", label: "Live Offers", title: "Live Offers" },
  { key: "cats", label: "Shop by type", title: "Shop by type" },
  { key: "shop", label: "Full catalogue", title: "Full catalogue", sub: "Names and prices follow our WhatsApp catalogue.", subNote: "The number of items is added in front automatically." },
  { key: "follow", label: "Watch the farm (reels)", title: "Watch the Farm. See the Fish." },
  { key: "how", label: "How to order", title: "How to order" },
  { key: "why", label: "Why Midhula Farm Hut", title: "Why Midhula Farm Hut" },
  { key: "gd", label: "Good to know", title: "Good to know before you order" },
  { key: "blog", label: "Blog", title: "From the Blog", sub: "Care guides, setup tips and farm updates." },
  { key: "faq", label: "FAQ", title: "Everything You Need to Know", sub: "Helpful answers before choosing your next aquarium fish." },
  { key: "reviews", label: "Reviews", title: "Reviews" },
];

export function cleanHeadings(raw: unknown): Headings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, out: Headings = {};
  for (const d of HEADING_DEFS) {
    const v = o[d.key];
    if (!v || typeof v !== "object") continue;
    const t = String((v as Record<string, unknown>).title ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    const s = String((v as Record<string, unknown>).sub ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    const r = v as Record<string, unknown>, hideTitle = r.hideTitle === true, off = d.key !== "shop" && r.off === true;
    if (t || s || hideTitle || off) out[d.key] = { ...(t ? { title: t } : {}), ...(s ? { sub: s } : {}), ...(hideTitle ? { hideTitle } : {}), ...(off ? { off } : {}) };
  }
  return out;
}

export function heading(h: Headings | undefined, key: HeadingKey): Heading {
  const d = HEADING_DEFS.find((x) => x.key === key)!;
  return { title: h?.[key]?.title || d.title, sub: h?.[key]?.sub || d.sub || "", hideTitle: h?.[key]?.hideTitle === true, off: h?.[key]?.off === true };
}

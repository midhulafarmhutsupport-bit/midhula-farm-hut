import { offerImageUrl } from "./offerTypes";
export const SECTION_TYPES = [
  { id: "image-text", label: "Image with text" }, { id: "gallery", label: "Image gallery" }, { id: "categories", label: "Fish categories" },
  { id: "featured", label: "Featured products" }, { id: "offers", label: "Offers and promotions" }, { id: "video", label: "Video" },
  { id: "showcase", label: "Cards, pictures and videos" }, { id: "text", label: "Text" }, { id: "features", label: "Features and highlights" }, { id: "banner", label: "Custom banner" },
] as const;
export type SectionType = (typeof SECTION_TYPES)[number]["id"];
/** Where a section is shown on the home page. */
export const PLACES = [
  { id: "top", label: "Under the top banner" }, { id: "offers", label: "After Live Offers" }, { id: "cats", label: "After Shop by type" },
  { id: "coll", label: "After New Arrivals and Favourites" }, { id: "shop", label: "After the Full catalogue" }, { id: "reviews", label: "After Reviews" }, { id: "end", label: "At the bottom, before the footer" },
] as const;
export type Place = (typeof PLACES)[number]["id"];
export type Block = { kind: "card" | "image" | "video"; video: string; id: string; title: string; text: string; img: string; url: string; label: string; icon: string; slug: string; newTab: boolean; style: "filled" | "outline" | "text" };
export type Section = {
  place: Place; id: string; type: SectionType; on: boolean; name: string;
  title: string; sub: string; img: string; imgRight: boolean; video: string;
  bg: string; bgImg: string; bgOv: number; fg: string; pad: "s" | "m" | "l"; align: "left" | "center" | "right"; wide: boolean; hideM: boolean; hideD: boolean;
  blocks: Block[];
};
const HEX = /^#[0-9a-fA-F]{6}$/, FILE = /^[a-z0-9][a-z0-9._-]{4,110}\.(webp|jpg|jpeg|png)$/i, ID = /^[a-z0-9]{4,16}$/;
const T = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
export const uid = () => Math.random().toString(36).slice(2, 10);
/** A link must be a site path, an https link, an in-page anchor, or wa:<message> (opens WhatsApp with that message). */
export const safeUrl = (v: unknown) => { const s = T(v, 300); return /^(https:\/\/\S+|\/\S*|#\S*|wa:.{0,200})$/.test(s) ? s : ""; };
export const youtubeEmbed = (v: string) => { const m = /^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(v); return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : ""; };
export const blockDefault = (): Block => ({ kind: "card", video: "", id: uid(), title: "", text: "", img: "", url: "", label: "", icon: "", slug: "", newTab: false, style: "filled" });
export function sectionDefault(type: SectionType): Section {
  const label = SECTION_TYPES.find((t) => t.id === type)!.label;
  const s: Section = { place: "top", id: uid(), type, on: true, name: label, title: "", sub: "", img: "", imgRight: false, video: "", bg: "", bgImg: "", bgOv: 40, fg: "", pad: "m", align: "left", wide: false, hideM: false, hideD: false, blocks: [] };
  if (type === "features") { s.title = "Why choose us"; s.align = "center"; s.blocks = [0, 1, 2].map(() => blockDefault()); }
  if (type === "categories") s.title = "Shop by type";
  if (type === "offers") s.title = "Offers";
  if (type === "banner") { s.align = "center"; s.bg = "#0f5c63"; s.fg = "#ffffff"; s.title = "Your heading"; s.blocks = [{ ...blockDefault(), label: "Order on WhatsApp", url: "wa:Hello Midhula Farm Hut" }]; }
  if (type === "showcase") { s.title = "Most Favourite Fish"; s.blocks = [0, 1, 2].map(() => blockDefault()); }
  if (type === "image-text") s.title = "Your heading";
  if (type === "text") s.title = "Your heading";
  return s;
}
const block = (raw: unknown): Block => {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, img = T(o.img, 120);
  return { kind: o.kind === "image" || o.kind === "video" ? o.kind : "card", video: /^https:\/\/\S+$/.test(T(o.video, 200)) && youtubeEmbed(T(o.video, 200)) ? T(o.video, 200) : "", id: ID.test(String(o.id)) ? String(o.id) : uid(), title: T(o.title, 80), text: T(o.text, 400), img: FILE.test(img) ? img : "", url: safeUrl(o.url), label: T(o.label, 30), icon: T(o.icon, 4), slug: /^[a-z0-9]+(-[a-z0-9]+)*$/i.test(String(o.slug ?? "")) ? String(o.slug) : "", newTab: o.newTab === true, style: o.style === "outline" || o.style === "text" ? o.style : "filled" };
};
/** Checks whatever is stored (published or draft) so a bad row can never break the page. */
export function cleanSections(raw: unknown): Section[] {
  const out: Section[] = [], ids = new Set<string>();
  for (const x of Array.isArray(raw) ? raw : []) {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, type = SECTION_TYPES.find((t) => t.id === o.type)?.id; if (!type) continue;
    let id = ID.test(String(o.id)) ? String(o.id) : uid(); if (ids.has(id)) id = uid(); ids.add(id);
    const img = T(o.img, 120);
    out.push({
      place: (PLACES.find((p) => p.id === o.place)?.id ?? "top") as Place, id, type, on: o.on !== false, name: T(o.name, 40) || SECTION_TYPES.find((t) => t.id === type)!.label, title: T(o.title, 100), sub: T(o.sub, 300), img: FILE.test(img) ? img : "", imgRight: o.imgRight === true, video: /^https:\/\/\S{5,200}$/.test(String(o.video ?? "")) ? String(o.video) : "",
      bg: HEX.test(String(o.bg)) ? String(o.bg).toLowerCase() : "", bgImg: FILE.test(T(o.bgImg, 120)) ? T(o.bgImg, 120) : "", bgOv: Math.max(0, Math.min(80, Math.round(Number(o.bgOv ?? 40)) || 0)), fg: HEX.test(String(o.fg)) ? String(o.fg).toLowerCase() : "", pad: o.pad === "s" || o.pad === "l" ? o.pad : "m", align: o.align === "center" || o.align === "right" ? o.align : "left",
      wide: o.wide === true, hideM: o.hideM === true, hideD: o.hideD === true, blocks: (Array.isArray(o.blocks) ? o.blocks : []).slice(0, 24).map(block),
    });
    if (out.length >= 20) break;
  }
  return out;
}
export const secImg = (p: string) => offerImageUrl(p) ?? "";

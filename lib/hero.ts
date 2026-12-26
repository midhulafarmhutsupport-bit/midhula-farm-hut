import { offerImageUrl } from "./offerTypes";
import { safeUrl } from "./sections";
export type HeroSlide = { img: string; mimg: string; pos: [number, number]; mpos: [number, number]; mfit: "cover" | "contain"; title: string; sub: string; tag: string; align: "left" | "center" | "right"; overlay: number; ovc: string; v: "t" | "m" | "b"; btns: Cta[]; texts: Txt[] };
export type Pos9 = "flow" | "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";
export const POS9: [Pos9, string][] = [["flow", "With the text"], ["tl", "Top left"], ["tc", "Top centre"], ["tr", "Top right"], ["ml", "Middle left"], ["mc", "Centre"], ["mr", "Middle right"], ["bl", "Bottom left"], ["bc", "Bottom centre"], ["br", "Bottom right"]];
/** A hero button. link: "" none, "#shop" section, "/offers" page, "https://…" website, "wa:message" WhatsApp (empty message = ask about the slide's heading). */
export type Cta = { id: string; on: boolean; label: string; link: string; newTab: boolean; style: "filled" | "outline" | "text"; bg: string; fg: string; size: number; weight: "500" | "700" | "800"; wide: boolean; h: number; padX: number; radius: number; border: number; shadow: boolean; icon: string; iconRight: boolean; pos: Pos9; mpos: Pos9 | "same"; mw: number; hideM: boolean; hideD: boolean };
export const ctaDefault = (label = "Shop now", link = "#shop"): Cta => ({ id: Math.random().toString(36).slice(2, 10), on: true, label, link, newTab: false, style: "filled", bg: "", fg: "", size: 15, weight: "800", wide: false, h: 46, padX: 24, radius: 12, border: 2, shadow: false, icon: "", iconRight: false, pos: "flow", mpos: "same", mw: 0, hideM: false, hideD: false });
/** An extra piece of text on a slide, with its own font, size, colour and place. mpos = its place on phones ("same" = as on computers). */
export type Txt = { id: string; on: boolean; text: string; font: "body" | "display" | "serif" | "script"; size: number; weight: "400" | "700" | "800"; color: string; align: "left" | "center" | "right"; lh: number; ls: number; pos: Pos9; mpos: Pos9 | "same"; hideM: boolean; hideD: boolean };
export const txtDefault = (): Txt => ({ id: Math.random().toString(36).slice(2, 10), on: true, text: "Your text", font: "display", size: 28, weight: "800", color: "#ffffff", align: "left", lh: 1.15, ls: 0, pos: "flow", mpos: "same", hideM: false, hideD: false });
/** How the buttons are laid out on phones only. Computers keep each button's own position. */
export type Mcta = { place: "overlay" | "below"; vpos: "t" | "m" | "b"; dir: "v" | "h"; align: "left" | "center" | "right"; w: number; gap: number; bottom: number; padX: number };
export const MCTA_DEFAULT: Mcta = { place: "overlay", vpos: "b", dir: "v", align: "center", w: 0, gap: 16, bottom: 24, padX: 20 };
export type Hero = { on: boolean; aquarium: boolean; aqFirst: boolean; autoplay: boolean; effect: "fade" | "slide" | "zoom"; interval: number; height: "s" | "m" | "l" | "a"; w: "full" | "content" | "custom"; wpx: number; arrows: boolean; dots: boolean; slides: HeroSlide[]; hpx: number; mh: "auto" | "s" | "m" | "l"; mhpx: number; mcta: Mcta };
export const HERO_DEFAULT: Hero = { on: false, aquarium: true, aqFirst: false, autoplay: true, effect: "fade", interval: 6, height: "a", w: "full", wpx: 1200, arrows: true, dots: true, slides: [], hpx: 0, mh: "auto", mhpx: 0, mcta: MCTA_DEFAULT };
const FILE = /^[a-z0-9][a-z0-9._-]{4,110}\.(webp|jpg|jpeg|png)$/i;
const P = (v: unknown, d: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : d; };
const pos = (v: unknown): [number, number] => (Array.isArray(v) ? [P(v[0], 50), P(v[1], 50)] : [50, 50]);
const T = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
const HEX = /^#[0-9a-fA-F]{6}$/, N = (v: unknown, lo: number, hi: number, d: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const hex = (v: unknown) => (HEX.test(String(v)) ? String(v).toLowerCase() : "");
const POSK = POS9.map((p) => p[0]) as string[];
const cta = (raw: unknown): Cta => {
  const o = (raw ?? {}) as Record<string, unknown>, d = ctaDefault("", ""), label = T(o.label, 30);
  const link = String(o.link ?? "").startsWith("wa:") ? "wa:" + T(String(o.link).slice(3), 200) : safeUrl(o.link);
  return { id: /^[a-z0-9]{4,16}$/.test(String(o.id)) ? String(o.id) : d.id, on: o.on !== false && !!label, label, link, newTab: o.newTab === true, style: o.style === "outline" || o.style === "text" ? o.style : "filled", bg: hex(o.bg), fg: hex(o.fg), size: N(o.size, 12, 28, 15), weight: o.weight === "500" || o.weight === "700" ? o.weight : "800", wide: o.wide === true, h: N(o.h, 32, 80, 46), padX: N(o.padX, 8, 64, 24), radius: N(o.radius, 0, 40, 12), border: N(o.border, 0, 6, 2), shadow: o.shadow === true, icon: T(o.icon, 4), iconRight: o.iconRight === true, pos: POSK.includes(String(o.pos)) ? (o.pos as Pos9) : "flow", mpos: POSK.includes(String(o.mpos)) ? (o.mpos as Pos9) : "same", mw: N(o.mw, 0, 360, 0), hideM: o.hideM === true, hideD: o.hideD === true };
};
/** Older slides had two fixed buttons (b1, b2). They become ordinary buttons the first time the slide is opened. */
const mcta = (raw: unknown): Mcta => {
  const o = (raw ?? {}) as Record<string, unknown>, D = MCTA_DEFAULT;
  return { place: o.place === "below" ? "below" : "overlay", vpos: o.vpos === "t" || o.vpos === "m" ? o.vpos : "b", dir: o.dir === "h" ? "h" : "v", align: o.align === "left" || o.align === "right" ? o.align : "center", w: N(o.w, 0, 360, D.w), gap: N(o.gap, 0, 40, D.gap), bottom: N(o.bottom, 0, 80, D.bottom), padX: N(o.padX, 0, 48, D.padX) };
};
const txt = (raw: unknown): Txt => {
  const o = (raw ?? {}) as Record<string, unknown>, d = txtDefault();
  return { id: /^[a-z0-9]{4,16}$/.test(String(o.id)) ? String(o.id) : d.id, on: o.on !== false, text: T(o.text, 160), font: o.font === "body" || o.font === "serif" || o.font === "script" ? o.font : "display", size: N(o.size, 12, 90, 28), weight: o.weight === "400" || o.weight === "700" ? o.weight : "800", color: hex(o.color) || "#ffffff", align: o.align === "center" || o.align === "right" ? o.align : "left", lh: Math.max(1, Math.min(2, Math.round(Number(o.lh ?? 1.15) * 10) / 10 || 1.15)), ls: N(o.ls, 0, 6, 0), pos: POSK.includes(String(o.pos)) ? (o.pos as Pos9) : "flow", mpos: POSK.includes(String(o.mpos)) ? (o.mpos as Pos9) : "same", hideM: o.hideM === true, hideD: o.hideD === true };
};
const legacy = (b: unknown): Cta[] => {
  const o = (b ?? {}) as Record<string, unknown>, label = T(o.label, 30); if (o.on !== true || !label) return [];
  const k = String(o.kind), link = k === "offers" ? "#offers" : k === "whatsapp" ? "wa:" : k === "url" ? safeUrl(o.url) : "#shop";
  return [{ ...ctaDefault(label, link), style: k === "whatsapp" ? "filled" : "filled", bg: k === "whatsapp" ? "#16a34a" : "", fg: k === "whatsapp" ? "#ffffff" : "" }];
};
/** Checks whatever is stored in settings.hero. Pictures are kept as file names in the offer-images bucket. */
export function cleanHero(raw: unknown): Hero {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const slides = (Array.isArray(o.slides) ? o.slides : []).slice(0, 6).map((s): HeroSlide => {
    const x = (s ?? {}) as Record<string, unknown>, img = T(x.img, 120);
    const mi = T(x.mimg, 120); return { img: FILE.test(img) ? img : "", mimg: FILE.test(mi) ? mi : "", pos: pos(x.pos), mpos: pos(x.mpos), mfit: x.mfit === "contain" ? "contain" : "cover", title: T(x.title, 90), sub: T(x.sub, 200), tag: T(x.tag, 30), align: x.align === "center" || x.align === "right" ? x.align : "left", overlay: Math.max(0, Math.min(80, Math.round(Number(x.overlay ?? 35)) || 0)), ovc: hex(x.ovc) || "#000000", v: x.v === "t" || x.v === "b" ? x.v : "m", btns: (Array.isArray(x.btns) ? x.btns.slice(0, 12).map(cta) : [...legacy(x.b1), ...legacy(x.b2)]), texts: (Array.isArray(x.texts) ? x.texts.slice(0, 8).map(txt) : []).filter((t) => t.text) };
  }).filter((s) => s.img);
  return { on: o.on === true, aquarium: o.aquarium !== false, aqFirst: o.aqFirst === true, autoplay: o.autoplay !== false, effect: o.effect === "slide" || o.effect === "zoom" ? o.effect : "fade", interval: Math.max(3, Math.min(15, Math.round(Number(o.interval ?? 6)) || 6)), height: o.height === "s" || o.height === "l" || o.height === "a" ? o.height : "m", w: o.w === "content" || o.w === "custom" ? o.w : "full", wpx: N(o.wpx, 700, 1920, 1200), arrows: o.arrows !== false, dots: o.dots !== false, slides, mh: o.mh === "s" || o.mh === "m" || o.mh === "l" ? o.mh : "auto", mcta: mcta(o.mcta), hpx: Number(o.hpx) ? N(o.hpx, 200, 900, 0) : 0, mhpx: Number(o.mhpx) ? N(o.mhpx, 160, 700, 0) : 0 };
}
export const heroImg = (p: string) => offerImageUrl(p) ?? "";

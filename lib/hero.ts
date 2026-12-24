import { offerImageUrl } from "./offerTypes";
export type HeroBtn = { on: boolean; label: string; kind: "catalogue" | "offers" | "whatsapp" | "url" | "none"; url: string };
export type HeroSlide = { img: string; mimg: string; pos: [number, number]; mpos: [number, number]; title: string; sub: string; tag: string; align: "left" | "center" | "right"; overlay: number; b1: HeroBtn; b2: HeroBtn };
export type Hero = { on: boolean; aquarium: boolean; autoplay: boolean; effect: "fade" | "slide" | "zoom"; interval: number; height: "s" | "m" | "l"; arrows: boolean; dots: boolean; slides: HeroSlide[] };
export const HERO_DEFAULT: Hero = { on: false, aquarium: true, autoplay: true, effect: "fade", interval: 6, height: "m", arrows: true, dots: true, slides: [] };
export const NO_BTN: HeroBtn = { on: false, label: "", kind: "none", url: "" };
const FILE = /^[a-z0-9][a-z0-9._-]{4,110}\.(webp|jpg|jpeg|png)$/i;
const P = (v: unknown, d: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : d; };
const pos = (v: unknown): [number, number] => (Array.isArray(v) ? [P(v[0], 50), P(v[1], 50)] : [50, 50]);
const T = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
const KINDS = ["catalogue", "offers", "whatsapp", "url", "none"] as const;
const btn = (b: unknown): HeroBtn => {
  const o = (b ?? {}) as Record<string, unknown>, k0 = (KINDS as readonly string[]).includes(String(o.kind)) ? (o.kind as HeroBtn["kind"]) : "none";
  const kind: HeroBtn["kind"] = k0 === "none" ? "catalogue" : k0, label = T(o.label, 30);
  let url = T(o.url, 300); if (kind === "url" && !/^(https:\/\/|\/|#)/.test(url)) url = "";
  const on = (o.on === undefined ? k0 !== "none" : o.on === true) && !!label && !(kind === "url" && !url);
  return { on, label, kind, url };
};
/** Checks whatever is stored in settings.hero. Pictures are kept as file names in the offer-images bucket. */
export function cleanHero(raw: unknown): Hero {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const slides = (Array.isArray(o.slides) ? o.slides : []).slice(0, 6).map((s): HeroSlide => {
    const x = (s ?? {}) as Record<string, unknown>, img = T(x.img, 120);
    const mi = T(x.mimg, 120); return { img: FILE.test(img) ? img : "", mimg: FILE.test(mi) ? mi : "", pos: pos(x.pos), mpos: pos(x.mpos ?? x.pos), title: T(x.title, 90), sub: T(x.sub, 200), tag: T(x.tag, 30), align: x.align === "center" || x.align === "right" ? x.align : "left", overlay: Math.max(0, Math.min(80, Math.round(Number(x.overlay ?? 35)) || 0)), b1: btn(x.b1), b2: btn(x.b2) };
  }).filter((s) => s.img);
  return { on: o.on === true, aquarium: o.aquarium !== false, autoplay: o.autoplay !== false, effect: o.effect === "slide" || o.effect === "zoom" ? o.effect : "fade", interval: Math.max(3, Math.min(15, Math.round(Number(o.interval ?? 6)) || 6)), height: o.height === "s" || o.height === "l" ? o.height : "m", arrows: o.arrows !== false, dots: o.dots !== false, slides };
}
export const heroImg = (p: string) => offerImageUrl(p) ?? "";

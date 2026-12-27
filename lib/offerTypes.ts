import type React from "react";
import { SUPABASE_URL } from "./supabase/env";
export type Offer = { id: string; title: string; body: string; price: string; badge: string; image: string | null; waText: string; ticker: string; inTicker: boolean; pinned: boolean; endsOn: string | null; video: string | null; slugs: string[]; details: string; original: string; layout: "auto" | "featured" | "grid" | "banner"; availability: "" | "few_left" | "sold_out"; highlights: { v: string; l: string }[]; chips: string[]; badgeText: string; showCountdown: boolean; showDiscount: boolean; tickLook: TickLook };
/** Own text look of one offer in the moving bar: colour, optional gradient (2-3 colours + angle), weight, italic, glow. Empty = the bar's common look. */
export type TickLook = { color: string; color2: string; color3: string; angle: number; weight: "" | "500" | "600" | "700" | "800" | "900"; italic: boolean; glow: boolean; shadow: boolean };
export const TICK_LOOK_NONE: TickLook = { color: "", color2: "", color3: "", angle: 90, weight: "", italic: false, glow: false, shadow: false };
const hexc = (v: unknown) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : "");
export function cleanTickLook(raw: unknown): TickLook {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, color = hexc(o.color);
  if (!color) return TICK_LOOK_NONE;
  const color2 = hexc(o.color2), a = Number(o.angle);
  return { color, color2, color3: color2 ? hexc(o.color3) : "", angle: Number.isFinite(a) ? Math.min(360, Math.max(0, Math.round(a))) : 90, weight: (["500", "600", "700", "800", "900"].includes(String(o.weight)) ? o.weight : "") as TickLook["weight"], italic: o.italic === true, glow: o.glow === true, shadow: o.shadow === true };
}
/** Famous text gradients the owner can pick in one tap. */
export const TICK_TEXT_GRADIENTS: { name: string; c: [string, string, string?]; angle: number }[] = [
  { name: "Instagram", c: ["#feda75", "#fa7e1e", "#d62976"], angle: 90 },
  { name: "Sunset", c: ["#ff512f", "#f09819"], angle: 90 },
  { name: "Fire", c: ["#f12711", "#f5af19"], angle: 90 },
  { name: "Gold", c: ["#f7d774", "#c9962b", "#fff0a8"], angle: 90 },
  { name: "Ocean", c: ["#00c6ff", "#0072ff"], angle: 90 },
  { name: "Aurora", c: ["#00f5a0", "#00d9f5", "#7b61ff"], angle: 90 },
  { name: "Neon pink", c: ["#ff0099", "#ffd166"], angle: 90 },
  { name: "Purple haze", c: ["#c471f5", "#fa71cd"], angle: 90 },
  { name: "Mint", c: ["#43e97b", "#38f9d7"], angle: 90 },
  { name: "Rose gold", c: ["#f6d5c5", "#e8a2a8", "#b76e79"], angle: 90 },
  { name: "Royal", c: ["#8e2de2", "#4a00e0", "#38bdf8"], angle: 90 },
  { name: "Candy", c: ["#ff9a9e", "#fad0c4", "#fbc2eb"], angle: 90 },
];
export function tickLookStyle(l?: TickLook | null): React.CSSProperties | undefined {
  if (!l || !l.color) return undefined;
  const st: React.CSSProperties = { fontWeight: l.weight || undefined, fontStyle: l.italic ? "italic" : undefined };
  const fx = [l.glow ? `drop-shadow(0 0 6px ${l.color}aa)` : "", l.shadow ? "drop-shadow(0 1px 1px rgba(0,0,0,.55))" : ""].filter(Boolean).join(" ");
  if (fx) st.filter = fx;
  if (l.color2) return { ...st, backgroundImage: `linear-gradient(${l.angle}deg, ${[l.color, l.color2, l.color3].filter(Boolean).join(", ")})`, WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent" };
  return { ...st, color: l.color, ...(l.glow ? { textShadow: `0 0 8px ${l.color}99` } : {}) };
}
export type OfferRow = { id: string; title: string; body: string; price_label: string; badge: string; image_path: string | null; wa_text: string; in_ticker: boolean; ticker_text: string; active: boolean; pinned: boolean; starts_on: string | null; ends_on: string | null; video_path: string | null; product_slugs: string[] | null; draft?: boolean; original_price_label?: string; details?: string; layout?: string; sort_order?: number; availability?: string; highlights?: unknown; chips?: unknown; badge_text?: string | null; show_countdown?: boolean; show_discount?: boolean; ticker_look?: unknown };
export const cleanHighlights = (x: unknown): { v: string; l: string }[] => (Array.isArray(x) ? x : []).map((h) => ({ v: String((h as { v?: unknown })?.v ?? "").slice(0, 14), l: String((h as { l?: unknown })?.l ?? "").slice(0, 24) })).filter((h) => h.v || h.l).slice(0, 4);
export const cleanChips = (x: unknown): string[] => (Array.isArray(x) ? x : []).map((c) => String(c ?? "").slice(0, 64).trim()).filter(Boolean).slice(0, 6);
/** A product tag is stored as "Name" or "Name|2 pc" (name, then the amount the owner typed). */
export const chipParts = (c: string) => { const [n, ...q] = c.split("|"); return { name: n.trim(), qty: q.join("|").trim() }; };
export const offerImageUrl = (p: string | null | undefined) => (p && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/offer-images/${p}` : null);

export const num = (t: string) => { const n = parseFloat(t.replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : 0; };
/** Adds the rupee sign when the owner typed only a number (499 becomes ₹499). */
export const rupeeLabel = (t: string) => (/^\s*\d[\d,.]*\s*$/.test(t) ? "₹" + t.trim() : t);
export const pctOff = (o: Offer) => { const a = num(o.original), b = num(o.price); return a > 0 && b > 0 && b < a ? Math.round((1 - b / a) * 100) : 0; };
export const saved = (o: Offer) => { const a = num(o.original), b = num(o.price); return a > 0 && b > 0 && b < a ? Math.round(a - b) : 0; };
/** Badge words: the owner's own text, else "21% OFF" worked out from the two prices (can be switched off per offer). */
export const offBadge = (o: Offer) => (o.badgeText ? o.badgeText : o.showDiscount && pctOff(o) > 0 ? `${pctOff(o)}% OFF` : "");

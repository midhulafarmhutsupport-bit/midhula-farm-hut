import type React from "react";
import { SUPABASE_URL } from "./supabase/env";
export type Offer = { id: string; title: string; body: string; price: string; badge: string; image: string | null; waText: string; ticker: string; inTicker: boolean; pinned: boolean; endsOn: string | null; video: string | null; slugs: string[]; details: string; original: string; layout: "auto" | "featured" | "grid" | "banner"; availability: "" | "few_left" | "sold_out"; highlights: { v: string; l: string }[]; chips: string[]; badgeText: string; showCountdown: boolean; showDiscount: boolean; tickLook: TickLook };
/** Own text look of one offer in the moving bar: colour, optional gradient end colour, weight, italic. Empty = the bar's common look. */
export type TickLook = { color: string; color2: string; weight: "" | "600" | "800"; italic: boolean };
export const TICK_LOOK_NONE: TickLook = { color: "", color2: "", weight: "", italic: false };
const hexc = (v: unknown) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : "");
export function cleanTickLook(raw: unknown): TickLook {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, color = hexc(o.color);
  return color ? { color, color2: hexc(o.color2), weight: o.weight === "600" || o.weight === "800" ? o.weight : "", italic: o.italic === true } : TICK_LOOK_NONE;
}
export function tickLookStyle(l?: TickLook | null): React.CSSProperties | undefined {
  if (!l || !l.color) return undefined;
  const st: React.CSSProperties = { fontWeight: l.weight || undefined, fontStyle: l.italic ? "italic" : undefined };
  if (l.color2) return { ...st, backgroundImage: `linear-gradient(90deg, ${l.color}, ${l.color2})`, WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent" };
  return { ...st, color: l.color };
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

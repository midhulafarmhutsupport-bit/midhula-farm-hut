import { SUPABASE_URL } from "./supabase/env";
export type Offer = { id: string; title: string; body: string; price: string; badge: string; image: string | null; waText: string; ticker: string; inTicker: boolean; pinned: boolean; endsOn: string | null; video: string | null; slugs: string[]; details: string; original: string; layout: "auto" | "featured" | "grid" | "banner"; availability: "" | "few_left" | "sold_out"; highlights: { v: string; l: string }[]; chips: string[]; badgeText: string; showCountdown: boolean };
export type OfferRow = { id: string; title: string; body: string; price_label: string; badge: string; image_path: string | null; wa_text: string; in_ticker: boolean; ticker_text: string; active: boolean; pinned: boolean; starts_on: string | null; ends_on: string | null; video_path: string | null; product_slugs: string[] | null; draft?: boolean; original_price_label?: string; details?: string; layout?: string; sort_order?: number; availability?: string; highlights?: unknown; chips?: unknown; badge_text?: string | null; show_countdown?: boolean };
export const cleanHighlights = (x: unknown): { v: string; l: string }[] => (Array.isArray(x) ? x : []).map((h) => ({ v: String((h as { v?: unknown })?.v ?? "").slice(0, 14), l: String((h as { l?: unknown })?.l ?? "").slice(0, 24) })).filter((h) => h.v || h.l).slice(0, 4);
export const cleanChips = (x: unknown): string[] => (Array.isArray(x) ? x : []).map((c) => String(c ?? "").slice(0, 30).trim()).filter(Boolean).slice(0, 6);
export const offerImageUrl = (p: string | null | undefined) => (p && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/offer-images/${p}` : null);

export const num = (t: string) => { const n = parseFloat(t.replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : 0; };
/** "₹100 OFF" worked out from the two prices unless the owner typed their own words. */
export const offBadge = (o: Offer) => {
  if (o.badgeText) return o.badgeText;
  const a = num(o.original), b = num(o.price);
  if (a > 0 && b > 0 && b < a) return a - b >= 10 && /₹|rs/i.test(o.original + o.price) ? `₹${Math.round(a - b)} OFF` : `${Math.round((1 - b / a) * 100)}% OFF`;
  return "";
};

import "server-only";
import { serviceClient } from "./supabase/service";
import { SUPABASE_URL } from "./supabase/env";

export type Offer = { id: string; title: string; body: string; price: string; badge: string; image: string | null; waText: string; ticker: string; inTicker: boolean; pinned: boolean; endsOn: string | null };
export type OfferRow = { id: string; title: string; body: string; price_label: string; badge: string; image_path: string | null; wa_text: string; in_ticker: boolean; ticker_text: string; active: boolean; pinned: boolean; starts_on: string | null; ends_on: string | null };

export const offerImageUrl = (p: string | null | undefined) => (p && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/offer-images/${p}` : null);
const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10); // India date

/** Offers that are switched on and inside their dates: pinned first, then newest. */
export async function liveOffers(): Promise<{ offers: Offer[]; showOffers: boolean; showTicker: boolean }> {
  try {
    const db = serviceClient(); if (!db) return { offers: [], showOffers: true, showTicker: true };
    const { data: st } = await db.from("settings").select("show_offers,show_ticker").eq("id", 1).maybeSingle();
    const d = today();
    const { data } = await db.from("offers").select("*").eq("active", true).or(`starts_on.is.null,starts_on.lte.${d}`).or(`ends_on.is.null,ends_on.gte.${d}`).order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(12);
    const offers = ((data ?? []) as OfferRow[]).map((r) => ({ id: r.id, title: r.title, body: r.body, price: r.price_label, badge: r.badge, image: offerImageUrl(r.image_path), waText: r.wa_text, ticker: r.ticker_text || r.title, inTicker: r.in_ticker, pinned: r.pinned, endsOn: r.ends_on }));
    return { offers, showOffers: st?.show_offers ?? true, showTicker: st?.show_ticker ?? true };
  } catch { return { offers: [], showOffers: true, showTicker: true }; }
}

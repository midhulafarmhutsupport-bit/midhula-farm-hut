import "server-only";
import { serviceClient } from "./supabase/service";
import { cleanTickLook, type TickLook } from "./offerTypes";
import { reelVideoUrl } from "./supabase/env";
import { offerImageUrl, cleanHighlights, cleanChips, rupeeLabel, type Offer, type OfferRow } from "./offerTypes";
export type { Offer, OfferRow };
export { offerImageUrl };


const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10); // India date

/** Offers that are switched on and inside their dates: pinned first, then newest. */
export async function liveOffers(): Promise<{ offers: Offer[]; showOffers: boolean; showTicker: boolean }> {
  try {
    const db = serviceClient(); if (!db) return { offers: [], showOffers: true, showTicker: true };
    const { data: st } = await db.from("settings").select("show_offers,show_ticker").eq("id", 1).maybeSingle();
    const d = today();
    const { data } = await db.from("offers").select("*").eq("active", true).eq("draft", false).or(`starts_on.is.null,starts_on.lte.${d}`).or(`ends_on.is.null,ends_on.gte.${d}`).order("pinned", { ascending: false }).order("sort_order", { ascending: true }).order("created_at", { ascending: false }).limit(12);
    const offers = ((data ?? []) as OfferRow[]).map((r) => ({ id: r.id, title: r.title, body: r.body, price: rupeeLabel(r.price_label), badge: r.badge, image: offerImageUrl(r.image_path), waText: r.wa_text, ticker: r.ticker_text || r.title, inTicker: r.in_ticker, pinned: r.pinned, endsOn: r.ends_on, video: reelVideoUrl(r.video_path) ?? null, slugs: r.product_slugs ?? [], details: r.details ?? "", original: rupeeLabel(r.original_price_label ?? ""), layout: (["featured", "grid", "banner"].includes(r.layout ?? "") ? r.layout : "auto") as Offer["layout"], availability: (r.availability === "few_left" || r.availability === "sold_out" ? r.availability : "") as Offer["availability"], highlights: cleanHighlights(r.highlights), chips: cleanChips(r.chips), badgeText: r.badge_text ?? "", showCountdown: r.show_countdown !== false, showDiscount: r.show_discount !== false, tickLook: cleanTickLook(r.ticker_look) }));
    return { offers, showOffers: st?.show_offers ?? true, showTicker: st?.show_ticker ?? true };
  } catch { return { offers: [], showOffers: true, showTicker: true }; }
}

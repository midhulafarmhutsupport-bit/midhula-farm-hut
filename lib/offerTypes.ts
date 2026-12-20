import { SUPABASE_URL } from "./supabase/env";
export type Offer = { id: string; title: string; body: string; price: string; badge: string; image: string | null; waText: string; ticker: string; inTicker: boolean; pinned: boolean; endsOn: string | null; video: string | null; slugs: string[] };
export type OfferRow = { id: string; title: string; body: string; price_label: string; badge: string; image_path: string | null; wa_text: string; in_ticker: boolean; ticker_text: string; active: boolean; pinned: boolean; starts_on: string | null; ends_on: string | null; video_path: string | null; product_slugs: string[] | null };
export const offerImageUrl = (p: string | null | undefined) => (p && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/offer-images/${p}` : null);

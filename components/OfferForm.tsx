"use client";
import { saveOffer } from "@/app/admin/actions";
import type { OfferRow } from "@/lib/offerTypes";
import OfferImage from "./OfferImage";
import OfferVideo from "./OfferVideo";
import FishPicker, { type FishOpt } from "./FishPicker";

/** Add / edit form for one offer post. */
export default function OfferForm({ o, fish }: { o?: OfferRow; fish: FishOpt[] }) {
  return (
    <form action={saveOffer} style={{ display: "grid", gap: 12 }}>
      {o && <input type="hidden" name="id" value={o.id} />}
      <label>Title (what the offer is)<input name="title" required minLength={2} maxLength={80} defaultValue={o?.title} placeholder="Babies combo: 6 cichlid babies" /></label>
      <label>Short text (optional)<textarea name="body" maxLength={300} rows={2} defaultValue={o?.body} placeholder="2 Turquoise Blue Jewel, 2 Red Jewel, 2 Rainbow cichlids, about 1 inch each" /></label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 160px" }}>Price (shown big)<input name="price_label" maxLength={30} defaultValue={o?.price_label} placeholder="₹499" /></label>
        <label style={{ flex: "1 1 160px" }}>Badge on the picture<input name="badge" maxLength={24} defaultValue={o?.badge} placeholder="Combo offer" /></label>
        <label>Starts on<input type="date" name="starts_on" defaultValue={o?.starts_on ?? ""} /></label>
        <label>Ends on (hides itself after)<input type="date" name="ends_on" defaultValue={o?.ends_on ?? ""} /></label>
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div><b>Picture</b><OfferImage initial={o?.image_path} /></div>
        <div><b>Video (optional)</b><OfferVideo initial={o?.video_path} /></div>
      </div>
      <div><b>Fish in this offer</b><FishPicker fish={fish} initial={o?.product_slugs ?? []} /></div>
      <label>Extra words in the WhatsApp message (optional)<input name="wa_text" maxLength={200} defaultValue={o?.wa_text} placeholder="Please send a real video of the babies." /></label>
      <label>Words in the moving bar at the top (optional)<input name="ticker_text" maxLength={120} defaultValue={o?.ticker_text} placeholder="Combo offer: 6 cichlid babies only ₹499" /></label>
      <p style={{ margin: 0, display: "flex", gap: 16, flexWrap: "wrap" }}>
        <label className="inl"><input type="checkbox" name="active" defaultChecked={o ? o.active : true} /> ON (show on the website)</label>
        <label className="inl"><input type="checkbox" name="in_ticker" defaultChecked={o?.in_ticker} /> Show in the moving bar</label>
        <label className="inl"><input type="checkbox" name="pinned" defaultChecked={o?.pinned} /> Put first</label>
      </p>
      <div><button type="submit">{o ? "Save changes" : "Add offer"}</button></div>
    </form>
  );
}

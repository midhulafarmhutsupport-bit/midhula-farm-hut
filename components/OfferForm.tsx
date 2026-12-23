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
        <label style={{ flex: "1 1 160px" }}>Offer price (shown big)<input name="price_label" maxLength={30} defaultValue={o?.price_label} placeholder="₹499" /></label>
        <label style={{ flex: "1 1 160px" }}>Original price (only if real)<input name="original_price_label" maxLength={30} defaultValue={o?.original_price_label} placeholder="₹650" /></label>
        <label style={{ flex: "1 1 160px" }}>Badge on the picture<input name="badge" maxLength={24} defaultValue={o?.badge} placeholder="Combo offer" /></label>
        <label>Starts on<input type="date" name="starts_on" defaultValue={o?.starts_on ?? ""} /></label>
        <label>Ends on (hides itself after)<input type="date" name="ends_on" defaultValue={o?.ends_on ?? ""} /></label>
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div><b>Picture</b><OfferImage initial={o?.image_path} /></div>
        <div><b>Video (optional)</b><OfferVideo initial={o?.video_path} /></div>
      </div>
      <label>Full offer details (shown when a visitor opens the offer)<textarea name="details" maxLength={1500} rows={4} defaultValue={o?.details} placeholder="What is included, size, packing, delivery, how long the offer runs." /></label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <label>Layout on the website<select name="layout" defaultValue={o?.layout ?? "auto"}><option value="auto">Automatic (first offer is the big card)</option><option value="featured">Big featured card</option><option value="grid">Small card</option><option value="banner">Small card (wide)</option></select></label>
        <label>Availability<select name="availability" defaultValue={o?.availability ?? ""}><option value="">Available</option><option value="few_left">Few left</option><option value="sold_out">Sold out</option></select></label>
        <label>Order (0 = first)<input className="num" type="number" name="sort_order" min={0} max={999} defaultValue={o?.sort_order ?? 0} /></label>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        <b>Big card details (shown when this is the featured offer)</b>
        <label>Four small boxes, one per line as &ldquo;big text | small text&rdquo;<textarea name="highlights_text" rows={4} maxLength={400} defaultValue={(o?.highlights as { v: string; l: string }[] | undefined)?.map((h) => `${h.v} | ${h.l}`).join("\n") ?? ""} placeholder={"6 | Babies\n3 | Varieties\n1 Inch | Size\nHealthy | & Active"} /></label>
        <label>Product tags, separated by commas (leave empty to use the fish chosen below)<input name="chips_text" maxLength={300} defaultValue={(o?.chips as string[] | undefined)?.join(", ") ?? ""} placeholder="Turquoise Blue Jewel, Red Jewel, Rainbow Cichlid" /></label>
        <label>Discount badge words (leave empty to work it out from the prices)<input name="badge_text" maxLength={20} defaultValue={o?.badge_text ?? ""} placeholder="₹100 OFF" /></label>
        <label className="inl"><input type="checkbox" name="show_discount" defaultChecked={o ? o.show_discount !== false : true} /> Show the discount percentage automatically (from offer and original price)</label>
        <label className="inl"><input type="checkbox" name="show_countdown" defaultChecked={o ? o.show_countdown !== false : true} /> Show &ldquo;Offer ends in&rdquo; countdown (needs an end date)</label>
      </div>
      <p className="adm-muted" style={{ margin: 0 }}>Upload a finished poster as it is. It is shown whole, never cropped. Portrait 4:5, square 1:1 or landscape 16:9 all work.</p>
      <div><b>Fish in this offer</b><FishPicker fish={fish} initial={o?.product_slugs ?? []} /></div>
      <label>Extra words in the WhatsApp message (optional)<input name="wa_text" maxLength={200} defaultValue={o?.wa_text} placeholder="Please send a real video of the babies." /></label>
      <label>Words in the moving bar at the top (optional)<input name="ticker_text" maxLength={120} defaultValue={o?.ticker_text} placeholder="Combo offer: 6 cichlid babies only ₹499" /></label>
      <p style={{ margin: 0, display: "flex", gap: 16, flexWrap: "wrap" }}>
        <label className="inl"><input type="checkbox" name="active" defaultChecked={o ? o.active : true} /> ON (untick to pause)</label>
        <label className="inl"><input type="checkbox" name="draft" defaultChecked={o?.draft} /> Draft (not public yet)</label>
        <label className="inl"><input type="checkbox" name="in_ticker" defaultChecked={o?.in_ticker} /> Show in the moving bar</label>
        <label className="inl"><input type="checkbox" name="pinned" defaultChecked={o?.pinned} /> Put first</label>
      </p>
      <div><button type="submit">{o ? "Save changes" : "Add offer"}</button></div>
    </form>
  );
}

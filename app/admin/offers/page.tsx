import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import OfferImage from "@/components/OfferImage";
import { saveOffer, toggleOffer, deleteOffer } from "../actions";
import { offerImageUrl, type OfferRow } from "@/lib/offers";

export const dynamic = "force-dynamic";
const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

function Fields({ o }: { o?: OfferRow }) {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {o && <input type="hidden" name="id" value={o.id} />}
      <label>Title (what the offer is)<input name="title" required minLength={2} maxLength={80} defaultValue={o?.title} placeholder="Babies combo: 6 cichlid babies" /></label>
      <label>Short text (optional)<textarea name="body" maxLength={300} rows={2} defaultValue={o?.body} placeholder="2 Turquoise Blue Jewel, 2 Red Jewel, 2 Rainbow cichlids, about 1 inch each" /></label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 160px" }}>Price (shown big)<input name="price_label" maxLength={30} defaultValue={o?.price_label} placeholder="₹499" /></label>
        <label style={{ flex: "1 1 160px" }}>Badge on the picture<input name="badge" maxLength={24} defaultValue={o?.badge} placeholder="Combo offer" /></label>
        <label>Starts on<input type="date" name="starts_on" defaultValue={o?.starts_on ?? ""} /></label>
        <label>Ends on (it hides itself after this day)<input type="date" name="ends_on" defaultValue={o?.ends_on ?? ""} /></label>
      </div>
      <div><b>Picture</b><OfferImage initial={o?.image_path} /></div>
      <label>Extra words in the WhatsApp message (optional)<input name="wa_text" maxLength={200} defaultValue={o?.wa_text} placeholder="Please send a real video of the babies." /></label>
      <label>Words in the moving bar at the top (optional)<input name="ticker_text" maxLength={120} defaultValue={o?.ticker_text} placeholder="Combo offer: 6 cichlid babies only ₹499" /></label>
      <p style={{ margin: 0 }}>
        <label className="inl"><input type="checkbox" name="active" defaultChecked={o ? o.active : true} />ON (show on the website)</label>
        <label className="inl"><input type="checkbox" name="in_ticker" defaultChecked={o?.in_ticker} />Show in the moving bar</label>
        <label className="inl"><input type="checkbox" name="pinned" defaultChecked={o?.pinned} />Put first</label>
      </p>
    </div>
  );
}

export default async function Offers(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("offers").select("*").order("created_at", { ascending: false });
  const rows = (data ?? []) as OfferRow[];
  const d = today();
  const state = (o: OfferRow) => !o.active ? "OFF" : o.starts_on && o.starts_on > d ? "Starts " + o.starts_on : o.ends_on && o.ends_on < d ? "Ended" : "LIVE";
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Offers and news</h1>
      <p style={{ color: "#5b6b7f" }}>Offers appear in a moving bar at the very top of the website and as picture cards right under the aquarium. Visitors tap <b>Order</b> and WhatsApp opens with the offer already written. Turn an offer OFF any time, or set an end date and it hides itself. To switch the whole bar or the whole section off, use Settings → Website sections.</p>

      <h2>Add an offer</h2>
      <form action={saveOffer} className="adm-card"><Fields /><div style={{ marginTop: 10 }}><button type="submit">Add offer</button></div></form>

      <h2 style={{ marginTop: 24 }}>Your offers</h2>
      {!rows.length && <p style={{ color: "#5b6b7f" }}>No offers yet.</p>}
      {rows.map((o) => (
        <details key={o.id} className="adm-card">
          <summary style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {o.image_path && /* eslint-disable-next-line @next/next/no-img-element */ <img src={offerImageUrl(o.image_path) ?? ""} alt="" width={44} height={44} style={{ objectFit: "cover", borderRadius: 8 }} />}
            <b>{o.title}</b> <span className="adm-pill">{state(o)}</span> {o.price_label && <small>{o.price_label}</small>}
          </summary>
          <form action={saveOffer} style={{ marginTop: 10 }}><Fields o={o} /><div style={{ marginTop: 10 }}><button type="submit">Save changes</button></div></form>
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <form action={toggleOffer}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="active" value={o.active ? "0" : "1"} /><button type="submit" className="sec">{o.active ? "Turn OFF" : "Turn ON"}</button></form>
            <form action={deleteOffer}><input type="hidden" name="id" value={o.id} /><button type="submit" className="danger">Delete offer</button></form>
          </div>
        </details>
      ))}
    </AdminShell>
  );
}

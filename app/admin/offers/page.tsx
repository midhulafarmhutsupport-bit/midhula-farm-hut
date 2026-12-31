import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import OfferForm from "@/components/OfferForm";
import OfferManager from "@/components/OfferManager";
import LiveStyleForm from "@/components/LiveStyleForm";
import { cleanLive } from "@/lib/liveStyle";
import TickerStyleForm from "@/components/TickerStyleForm";
import { getContent } from "@/lib/content";
import { cleanTicker } from "@/lib/tickerStyle";
import { slugify } from "@/lib/data";
import { loadPhotos } from "@/lib/photos";
import type { OfferRow } from "@/lib/offers";

export const dynamic = "force-dynamic";

export default async function Offers(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("offers").select("*").order("pinned", { ascending: false }).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  const rows = (data ?? []) as OfferRow[];
  const [{ products, settings, categories }, { data: st }] = await Promise.all([getContent(), userClient().from("settings").select("ticker_style,live_style").eq("id", 1).maybeSingle()]);
  const cutouts = loadPhotos(), lab = new Map(categories.map((c) => [c.key, c.label]));
  const fish = products.map((p) => { const slug = p.slug ?? slugify(p.name); return { slug, name: p.name, cat: p.cat, label: lab.get(p.cat) ?? p.cat, img: p.img ?? p.cutout ?? cutouts[slug]?.src }; });
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Offers and news</h1>
      <p style={{ color: "var(--muted)" }}>Post an offer with a picture or a video, add the fish it is about, and visitors tap <b>Order</b>: WhatsApp opens with the offer, the fish names and the link already written. Offers also run in the moving bar at the top. Switch the whole bar or section off in Settings → Website sections.</p>

      <details className="adm-card" open={rows.length === 0}>
        <summary><h2 style={{ display: "inline", margin: 0 }}>Add an offer</h2></summary>
        <div style={{ marginTop: 12 }}><OfferForm fish={fish} /></div>
      </details>

      <h2 style={{ marginTop: 24 }}>Your offers</h2>
      <OfferManager initial={rows} fish={fish} />

      <h2 style={{ marginTop: 28 }}>&ldquo;Live now&rdquo; badge</h2>
      <LiveStyleForm initial={cleanLive((st as { live_style?: unknown } | null)?.live_style)} />

      <h2 style={{ marginTop: 28 }}>Moving bar style</h2>
      <TickerStyleForm initial={cleanTicker(st?.ticker_style)} announcement={settings.announcement ?? ""} />
    </AdminShell>
  );
}

import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import CollectionsForm from "@/components/CollectionsForm";
import { cleanCollections } from "@/lib/homeCollections";
import { getContent } from "@/lib/content";
import { slugify } from "@/lib/data";
import { loadPhotos } from "@/lib/photos";

export const dynamic = "force-dynamic";
export default async function CollectionsPage(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("settings").select("home_collections").eq("id", 1).maybeSingle();
  const { products } = await getContent();
  const items = products.map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name, label: p.cat, img: p.cutout ?? p.img ?? loadPhotos()[p.slug ?? slugify(p.name)]?.src }));
  const added = products.filter((p) => p.arrivalAt).length;
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>New Arrivals and Customer Favourites</h1>
      <p style={{ color: "var(--muted)" }}>Two sections on the home page, between Shop by type and Live Offers. New Arrivals shows the fish you tick "Show in New Arrivals" for in Products, newest first. Customer Favourites shows only the products you pick here, or tick "Show in Customer Favourites" on a product in Products. A section stays hidden while it has nothing to show. Sold-out and coming-soon products are never shown. {added} product{added === 1 ? " is" : "s are"} in New Arrivals now.</p>
      <CollectionsForm initial={cleanCollections((data as { home_collections?: unknown } | null)?.home_collections)} items={items} />
    </AdminShell>
  );
}

import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import ThemeForm from "@/components/ThemeForm";
import { cleanTheme } from "@/lib/theme";
import TankBgForm from "@/components/TankBgForm";
import AquariumForm from "@/components/AquariumForm";
import { getContent } from "@/lib/content";
import { cleanAquarium } from "@/lib/aquarium";
import { isFish } from "@/lib/kind";
import { slugify, CATEGORIES } from "@/lib/data";

export const dynamic = "force-dynamic";
export default async function ThemePage(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("settings").select("theme,tank_bg,card_bg,tank_bg_cards,aquarium,tank_bgs").eq("id", 1).maybeSingle();
  const { products } = await getContent();
  const fishList = products.filter((p) => isFish(p) && !p.mix).map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name, cat: p.cat }));
  const cats = [...new Set(fishList.map((f) => f.cat))];
  const shop = CATEGORIES.map((c) => ({ key: c.key, label: c.label, items: products.filter((p) => p.cat === c.key && !p.mix).map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name })) })).filter((c) => c.items.length);
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Theme</h1>
      <p style={{ color: "var(--muted)" }}>Choose the colours and fonts of the website and whether it opens dark or white. The preview shows the change at once; nothing goes live until you press Save. The moving news bar has its own look under Offers.</p>
      <TankBgForm tank={(data as { tank_bg?: string | null } | null)?.tank_bg ?? null} card={(data as { card_bg?: string | null } | null)?.card_bg ?? null} cards={(data as { tank_bg_cards?: boolean | null } | null)?.tank_bg_cards ?? true} extras={((data as { tank_bgs?: unknown } | null)?.tank_bgs as string[] | undefined) ?? []} />
      <AquariumForm initial={cleanAquarium((data as { aquarium?: unknown } | null)?.aquarium)} fish={fishList} cats={cats} shop={shop} />
      <ThemeForm initial={cleanTheme(data?.theme)} />
    </AdminShell>
  );
}

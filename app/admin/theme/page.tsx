import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import ThemeForm from "@/components/ThemeForm";
import { cleanTheme } from "@/lib/theme";
import TankBgForm from "@/components/TankBgForm";

export const dynamic = "force-dynamic";
export default async function ThemePage(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("settings").select("theme,tank_bg,card_bg,tank_bg_cards").eq("id", 1).maybeSingle();
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Theme</h1>
      <p style={{ color: "var(--muted)" }}>Choose the colours and fonts of the website and whether it opens dark or white. The preview shows the change at once; nothing goes live until you press Save. The moving news bar has its own look under Offers.</p>
      <TankBgForm tank={(data as { tank_bg?: string | null } | null)?.tank_bg ?? null} card={(data as { card_bg?: string | null } | null)?.card_bg ?? null} cards={(data as { tank_bg_cards?: boolean | null } | null)?.tank_bg_cards ?? true} />
      <ThemeForm initial={cleanTheme(data?.theme)} />
    </AdminShell>
  );
}

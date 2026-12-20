import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import ThemeForm from "@/components/ThemeForm";
import { cleanTheme } from "@/lib/theme";

export const dynamic = "force-dynamic";
export default async function ThemePage(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("settings").select("theme").eq("id", 1).maybeSingle();
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Theme</h1>
      <p style={{ color: "var(--muted)" }}>Choose the colours and fonts of the website and whether it opens dark or white. The preview shows the change at once; nothing goes live until you press Save. The moving news bar has its own look under Offers.</p>
      <ThemeForm initial={cleanTheme(data?.theme)} />
    </AdminShell>
  );
}

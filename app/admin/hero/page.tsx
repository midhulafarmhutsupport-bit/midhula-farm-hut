import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import HeroForm from "@/components/HeroForm";
import { cleanHero } from "@/lib/hero";

export const dynamic = "force-dynamic";
export default async function HeroPage(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("settings").select("hero").eq("id", 1).maybeSingle();
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Hero banner</h1>
      <p style={{ color: "var(--muted)" }}>A big picture slider at the top of the website, like an online shop. Add up to 6 slides. Each slide has a picture, words and up to two buttons (Shop, Offers, WhatsApp order or your own link).</p>
      <HeroForm initial={cleanHero((data as { hero?: unknown } | null)?.hero)} />
    </AdminShell>
  );
}

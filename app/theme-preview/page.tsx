import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { getContent } from "@/lib/content";
import { liveOffers } from "@/lib/offers";
import { cleanTicker } from "@/lib/tickerStyle";
import { cleanHero } from "@/lib/hero";
import { cleanSections } from "@/lib/sections";
import PreviewFrame from "@/components/PreviewFrame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Preview", robots: { index: false, follow: false } };
/** Admin-only. Shown inside the Theme editor. */
export default async function Page() {
  await requireAdmin();
  const [{ products, settings, categories }, { offers }] = await Promise.all([getContent(), liveOffers()]);
  const { data } = await userClient().from("settings").select("theme_draft").eq("id", 1).maybeSingle();
  const raw = ((data as { theme_draft?: Record<string, unknown> } | null)?.theme_draft ?? {}) as Record<string, unknown>;
  const first = { ticker: cleanTicker(raw.ticker ?? settings.tickerStyle), hero: cleanHero(raw.hero ?? settings.hero), sections: cleanSections(raw.sections ?? settings.sections) };
  return <PreviewFrame theme={settings.theme} announcement={settings.announcement ?? ""} products={products} categories={categories.filter((c) => products.some((p) => p.cat === c.key))} offers={offers} first={first} />;
}

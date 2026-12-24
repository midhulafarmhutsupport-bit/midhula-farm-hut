import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { getContent } from "@/lib/content";
import { cleanTicker } from "@/lib/tickerStyle";
import { cleanHero } from "@/lib/hero";
import { cleanSections } from "@/lib/sections";
import { slugify } from "@/lib/data";
import ThemeEditor from "@/components/ThemeEditor";

export const dynamic = "force-dynamic";
export default async function EditorPage() {
  await requireAdmin();
  const [{ products, settings, categories }, { data }] = await Promise.all([getContent(), userClient().from("settings").select("theme_draft, theme_draft_at").eq("id", 1).maybeSingle()]);
  const row = (data ?? {}) as { theme_draft?: Record<string, unknown> | null; theme_draft_at?: string | null };
  const pub = { ticker: settings.tickerStyle, hero: settings.hero, sections: settings.sections };
  const dr = row.theme_draft;
  const draft = dr ? { ticker: cleanTicker(dr.ticker), hero: cleanHero(dr.hero), sections: cleanSections(dr.sections) } : null;
  return <ThemeEditor published={pub} draft={draft} draftAt={row.theme_draft_at ?? null} announcement={settings.announcement ?? ""} products={products.map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name }))} categories={categories.map((c) => ({ key: c.key, label: c.label }))} />;
}

import "server-only";
import { serviceClient } from "./supabase/service";
import { DEFAULT_TEXT, parseWhy, parseGood, parseFaq, type Blocks, type BlockKey } from "./blocks";

/** Text for each block: the owner's saved version if there is one, otherwise the original. */
export async function blockTexts(): Promise<Record<BlockKey, string> & { edited: Record<BlockKey, boolean> }> {
  const t = { ...DEFAULT_TEXT }, edited = { why: false, good: false, faq: false };
  try {
    const db = serviceClient();
    const { data } = db ? await db.from("site_blocks").select("key,body") : { data: null };
    for (const r of data ?? []) if (r.key in t && r.body?.trim()) { t[r.key as BlockKey] = r.body; edited[r.key as BlockKey] = true; }
  } catch { /* use the originals */ }
  return { ...t, edited };
}
export async function publicBlocks(): Promise<Blocks> {
  const t = await blockTexts();
  return { why: parseWhy(t.why), good: parseGood(t.good), faq: parseFaq(t.faq) };
}

import "server-only";
import { serviceClient } from "./supabase/service";
import { stateOf, toPublic, type PublicUpdate, type UpdateRow } from "./updateTypes";

/** Posts that are published, started and not expired. Drafts, scheduled and expired posts never reach visitors. */
export async function publicUpdates(limit = 40): Promise<PublicUpdate[]> {
  const db = serviceClient();
  if (!db) return [];
  try {
    const { data, error } = await db.from("updates").select("*").eq("status", "published").order("priority", { ascending: false }).order("publish_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(limit * 2);
    if (error) return [];
    return ((data ?? []) as UpdateRow[]).filter((r) => stateOf(r) === "live").slice(0, limit).map(toPublic);
  } catch { return []; }
}
export async function getUpdate(slug: string): Promise<PublicUpdate | null> {
  const db = serviceClient();
  if (!db || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  try {
    const { data } = await db.from("updates").select("*").eq("slug", slug).maybeSingle();
    const r = data as UpdateRow | null;
    return r && stateOf(r) === "live" ? toPublic(r) : null;
  } catch { return null; }
}

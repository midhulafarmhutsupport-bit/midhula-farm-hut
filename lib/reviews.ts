import "server-only";
import { serviceClient } from "./supabase/service";

export type Review = { id: string; name: string; place: string | null; rating: number; body: string; created_at: string; source: string | null; media: { p: string; t: "image" | "video" }[] };

// Only reviews that the owner has approved are ever shown on the public site.
export async function getReviews(): Promise<Review[]> {
  const db = serviceClient();
  if (!db) return [];
  try {
    const { data, error } = await db.from("reviews").select("id,name,place,rating,body,created_at,source,reviewed_on,media").eq("status", "approved").order("created_at", { ascending: false }).limit(40);
    return error ? [] : (data as any[]).map((r) => ({ ...r, media: Array.isArray(r.media) ? r.media : [], created_at: r.reviewed_on ?? r.created_at }));
  } catch { return []; }
}

import "server-only";
import { serviceClient } from "./supabase/service";
import { reelVideoUrl } from "./supabase/env";

export type ReviewVideo = { id: string; src: string; pinned: boolean };
/** A path starting with "/" is a file shipped with the website; anything else is a video uploaded from the admin. */
export const videoSrc = (path: string) => (path.startsWith("/") ? path : reelVideoUrl(path) ?? "");

// Pinned videos first, then the order the owner set.
export async function getReviewVideos(): Promise<ReviewVideo[]> {
  const db = serviceClient();
  if (!db) return [];
  try {
    const { data, error } = await db.from("review_videos").select("id,path,pinned,sort_order,created_at").order("pinned", { ascending: false }).order("sort_order", { ascending: true }).order("created_at", { ascending: false }).limit(60);
    return error ? [] : (data as { id: string; path: string; pinned: boolean }[]).map((r) => ({ id: r.id, src: videoSrc(r.path), pinned: r.pinned })).filter((v) => v.src);
  } catch { return []; }
}

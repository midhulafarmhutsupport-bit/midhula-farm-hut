import "server-only";
import { serviceClient } from "./supabase/service";
import { SUPABASE_URL } from "./supabase/env";

export type Post = {
  id: string; slug: string; title: string; excerpt: string; body: string; cover_path: string | null; category: string; tags: string[];
  status: "draft" | "published"; published_at: string | null; seo_title: string; seo_description: string; updated_at: string;
};
export const coverUrl = (p: string | null | undefined) => (p && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/offer-images/${p}` : null);
export const postDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
export const readMins = (t: string) => Math.max(1, Math.round(t.split(/\s+/).length / 200));
const live = (p: Post) => p.status === "published" && !!p.published_at && new Date(p.published_at) <= new Date();

/** Published posts only, newest first. Drafts and future-dated posts never reach visitors. */
export async function publicPosts(limit = 60): Promise<Post[]> {
  const db = serviceClient();
  if (!db) return [];
  try {
    const { data, error } = await db.from("posts").select("*").eq("status", "published").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(limit);
    return error ? [] : ((data ?? []) as Post[]);
  } catch { return []; }
}
export async function getPost(slug: string): Promise<Post | null> {
  const db = serviceClient();
  if (!db || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  try {
    const { data } = await db.from("posts").select("*").eq("slug", slug).maybeSingle();
    const p = data as Post | null;
    return p && live(p) ? p : null;
  } catch { return null; }
}

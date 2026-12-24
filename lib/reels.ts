import "server-only";
import { serviceClient } from "./supabase/service";
import { syncInstagram } from "./instagram";
import { cleanTags, tagDefault, type ReelTag } from "./reelTags";

export type Reel = { id: string; code: string; kind: "reel" | "p" | "tv"; title: string; slugs: string[]; names: string[]; video: string | null; published: boolean; pinned: boolean; created_at: string; source: string; description: string; thumb: string | null; sortOrder: number; tags: ReelTag[]; waOn: boolean; waText: string };

/** Accepts a normal Instagram link and returns its short code, or null. Only instagram.com reel / post / tv links are accepted. */
export function parseInstagram(input: string): { code: string; kind: "reel" | "p" | "tv" } | null {
  const m = input.trim().match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:[A-Za-z0-9._]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})/i);
  if (!m) return null;
  const k = m[1].toLowerCase();
  return { code: m[2], kind: k === "reels" ? "reel" : (k as "reel" | "p" | "tv") };
}

const map = (r: any): Reel => ({ id: r.id, code: r.code, kind: r.kind, title: r.title ?? "", slugs: r.product_slugs ?? [], names: r.extra_names ?? [], video: r.video_path ?? null, published: !!r.published, pinned: !!r.pinned, created_at: r.created_at, source: r.source ?? "manual", description: r.description ?? "", thumb: r.thumb_path ?? null, sortOrder: r.sort_order ?? 0, tags: tagsOf(r), waOn: r.wa_on !== false, waText: r.wa_text ?? "" });
/** Saved tags win. Older reels only have the plain fish list, so those become tags with the usual defaults. */
const tagsOf = (r: any): ReelTag[] => { const t = cleanTags(r.tags); if (t.length) return t; return [...(r.product_slugs ?? []).map((s: string) => tagDefault("fish", s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), s)), ...(r.extra_names ?? []).map((n: string) => tagDefault("fish", n))].slice(0, 20); };

/** Reels shown on the public site: pinned first, then newest. */
export async function publicReels(): Promise<Reel[]> {
  try {
    const db = serviceClient(); if (!db) return [];
    const { data: st } = await db.from("settings").select("show_reels,ig_max,reels_order").eq("id", 1).maybeSingle();
    if (st && st.show_reels === false) return [];
    await syncInstagram().catch(() => {}); // only does anything when automatic sync is on and the last check was over 20 minutes ago
    if (st?.ig_max === 0) return [];
    const { data, error } = await db.from("reels").select("*").eq("published", true).not("video_path", "is", null).order(st?.reels_order === "manual" ? "sort_order" : "pinned", { ascending: st?.reels_order === "manual" }).order("created_at", { ascending: false }).limit(st?.ig_max ?? 8);
    return error || !data ? [] : data.map(map);
  } catch { return []; }
}

export async function allReels(): Promise<Reel[]> {
  try {
    const db = serviceClient(); if (!db) return [];
    const { data } = await db.from("reels").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }).limit(500);
    return (data ?? []).map(map);
  } catch { return []; }
}

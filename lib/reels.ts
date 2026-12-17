import "server-only";
import { serviceClient } from "./supabase/service";

export type Reel = { id: string; code: string; kind: "reel" | "p" | "tv"; title: string; slugs: string[]; published: boolean; pinned: boolean; created_at: string };

/** Accepts a normal Instagram link and returns its short code, or null. Only instagram.com reel / post / tv links are accepted. */
export function parseInstagram(input: string): { code: string; kind: "reel" | "p" | "tv" } | null {
  const m = input.trim().match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:[A-Za-z0-9._]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})/i);
  if (!m) return null;
  const k = m[1].toLowerCase();
  return { code: m[2], kind: k === "reels" ? "reel" : (k as "reel" | "p" | "tv") };
}

const map = (r: any): Reel => ({ id: r.id, code: r.code, kind: r.kind, title: r.title ?? "", slugs: r.product_slugs ?? [], published: !!r.published, pinned: !!r.pinned, created_at: r.created_at });

/** Reels shown on the public site: pinned first, then newest. */
export async function publicReels(): Promise<Reel[]> {
  try {
    const db = serviceClient(); if (!db) return [];
    const { data, error } = await db.from("reels").select("*").eq("published", true).order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(12);
    return error || !data ? [] : data.map(map);
  } catch { return []; }
}

export async function allReels(): Promise<Reel[]> {
  try {
    const db = serviceClient(); if (!db) return [];
    const { data } = await db.from("reels").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(200);
    return (data ?? []).map(map);
  } catch { return []; }
}

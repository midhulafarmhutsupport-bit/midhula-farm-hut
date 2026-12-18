import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase/service";
import { ipHash, sameOrigin } from "@/lib/clientIp";
import { MEDIA_PATH, MAX_IMAGES, MAX_VIDEOS, kindOf, looksRight, type RMedia } from "@/lib/reviewMedia";

export const dynamic = "force-dynamic";
const PER_IP_PER_DAY = 2, ALL_PER_DAY = 60, MAX_PENDING = 80;
const json = (ok: boolean, message: string, status = 200) => NextResponse.json({ ok, message }, { status, headers: { "Cache-Control": "no-store" } });
const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const THANKS = "Thank you! Your review will appear after the owner checks it.";

// A visitor sends a review (with optional photos or one short video). It is saved as 'pending' and shows only after the owner approves it.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json(false, "Not allowed", 403);
  const db = serviceClient();
  if (!db) return json(false, "Reviews are not available right now. Please try again later.", 503);

  let b: Record<string, unknown>;
  try { const raw = await req.text(); if (raw.length > 3000) return json(false, "Too long", 413); b = JSON.parse(raw); } catch { return json(false, "Bad request", 400); }

  if (clean(b.website, 50)) return json(true, THANKS); // hidden spam-trap field: pretend success
  const name = clean(b.name, 40), place = clean(b.place, 40), body = clean(b.body, 600);
  const rating = Number(b.rating);
  if (name.length < 2) return json(false, "Please enter your name.", 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json(false, "Please choose 1 to 5 stars.", 400);
  if (body.length < 10) return json(false, "Please write at least a short sentence (10 letters).", 400);
  if (/https?:|www\.|\.com\b|\.in\b|@/i.test(body + " " + name + " " + place)) return json(false, "Please do not put links or email addresses in a review.", 400);

  // Photos and video: only files this site's own upload step created, the right number, and really the type they say.
  const paths = Array.isArray(b.media) ? (b.media as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const bad = async (msg: string) => { if (paths.length) await db.storage.from("review-media").remove(paths.filter((p) => /^p\//.test(p) && MEDIA_PATH.test(p))); return json(false, msg, 400); };
  if (paths.length > MAX_IMAGES + MAX_VIDEOS || new Set(paths).size !== paths.length || paths.some((p) => !/^p\//.test(p) || !MEDIA_PATH.test(p))) return bad("There is a problem with the photos or video. Please try again.");
  if (paths.filter((p) => kindOf(p) === "image").length > MAX_IMAGES || paths.filter((p) => kindOf(p) === "video").length > MAX_VIDEOS) return bad("You can add up to 3 photos and 1 video.");
  for (const p of paths) {
    const s = await db.storage.from("review-media").createSignedUrl(p, 60);
    if (s.error || !s.data) return bad("One of the files did not upload. Please try again.");
    const r = await fetch(s.data.signedUrl, { headers: { Range: "bytes=0-31" }, cache: "no-store" }).catch(() => null);
    if (!r || !(r.status === 200 || r.status === 206)) return bad("One of the files did not upload. Please try again.");
    if (!looksRight(p, new Uint8Array(await r.arrayBuffer()).slice(0, 32))) return bad("One of the files is not a real photo or video.");
  }

  const hash = ipHash(req, "review"), since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const mine = await db.from("reviews").select("id", { count: "exact", head: true }).eq("ip_hash", hash).gte("created_at", since);
  if ((mine.count ?? 0) >= PER_IP_PER_DAY) return bad("You have already sent a review today. Thank you!");
  const all = await db.from("reviews").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((all.count ?? 0) >= ALL_PER_DAY) return bad("Too many reviews right now. Please try again tomorrow.");
  const pend = await db.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending");
  if ((pend.count ?? 0) >= MAX_PENDING) return bad("We have a lot of reviews to check. Please try again in a few days.");

  const media: RMedia[] = paths.map((p) => ({ p, t: kindOf(p) }));
  const { error } = await db.from("reviews").insert({ name, place: place || null, rating, body, status: "pending", ip_hash: hash, source: "website", media });
  if (error) return bad("Could not save your review. Please try again.");
  return json(true, THANKS);
}

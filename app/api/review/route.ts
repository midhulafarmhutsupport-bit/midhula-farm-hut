import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { serviceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";
const PER_IP_PER_DAY = 2;
const ALL_PER_DAY = 60;
const json = (ok: boolean, message: string, status = 200) => NextResponse.json({ ok, message }, { status, headers: { "Cache-Control": "no-store" } });
const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

// A visitor sends a review. It is saved as 'pending' and only appears on the site after the owner approves it.
export async function POST(req: Request) {
  const origin = req.headers.get("origin"), host = req.headers.get("host");
  if (!origin) return json(false, "Not allowed", 403);
  try { if (new URL(origin).host !== host) return json(false, "Not allowed", 403); } catch { return json(false, "Not allowed", 403); }

  const db = serviceClient();
  if (!db) return json(false, "Reviews are not available right now. Please try again later.", 503);

  let b: Record<string, unknown>;
  try { const raw = await req.text(); if (raw.length > 2000) return json(false, "Too long", 413); b = JSON.parse(raw); } catch { return json(false, "Bad request", 400); }

  if (clean(b.website, 50)) return json(true, "Thank you! Your review will appear after the owner checks it."); // hidden spam-trap field: pretend success
  const name = clean(b.name, 40), place = clean(b.place, 40), body = clean(b.body, 600);
  const rating = Number(b.rating);
  if (name.length < 2) return json(false, "Please enter your name.", 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json(false, "Please choose 1 to 5 stars.", 400);
  if (body.length < 10) return json(false, "Please write at least a short sentence (10 letters).", 400);
  if (/https?:|www\.|\.com\b|\.in\b|@/i.test(body + " " + name + " " + place)) return json(false, "Please do not put links or email addresses in a review.", 400);

  const fwd = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const salt = process.env.LEAD_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const ip_hash = createHash("sha256").update("review" + salt + fwd).digest("hex").slice(0, 32); // the real IP is never stored
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const mine = await db.from("reviews").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gte("created_at", since);
  if ((mine.count ?? 0) >= PER_IP_PER_DAY) return json(false, "You have already sent a review today. Thank you!", 429);
  const all = await db.from("reviews").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((all.count ?? 0) >= ALL_PER_DAY) return json(false, "Too many reviews right now. Please try again tomorrow.", 429);

  const { error } = await db.from("reviews").insert({ name, place: place || null, rating, body, status: "pending", ip_hash });
  if (error) return json(false, "Could not save your review. Please try again.", 500);
  return json(true, "Thank you! Your review will appear after the owner checks it.");
}

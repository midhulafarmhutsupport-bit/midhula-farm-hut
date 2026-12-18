import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { serviceClient } from "@/lib/supabase/service";
import { ipHash, sameOrigin } from "@/lib/clientIp";
import { IMG_EXT, VID_EXT } from "@/lib/reviewMedia";

export const dynamic = "force-dynamic";
const PER_IP_PER_DAY = 8, ALL_PER_DAY = 300;
const out = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Gives the visitor's browser one short-lived permission to upload ONE file into the review folder (images up to 25 MB are blocked by the bucket rules).
export async function POST(req: Request) {
  if (!sameOrigin(req)) return out({ ok: false, message: "Not allowed" }, 403);
  const db = serviceClient(); if (!db) return out({ ok: false, message: "Uploads are not available right now." }, 503);
  let b: { kind?: unknown; ext?: unknown };
  try { const raw = await req.text(); if (raw.length > 300) return out({ ok: false, message: "Bad request" }, 413); b = JSON.parse(raw); } catch { return out({ ok: false, message: "Bad request" }, 400); }
  const kind = b.kind === "video" ? "video" : b.kind === "image" ? "image" : null;
  const ext = String(b.ext ?? "");
  if (!kind || !((kind === "image" ? IMG_EXT : VID_EXT) as readonly string[]).includes(ext)) return out({ ok: false, message: "That file type is not allowed." }, 400);

  const hash = ipHash(req, "review-upload"), since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const mine = await db.from("review_uploads").select("id", { count: "exact", head: true }).eq("ip_hash", hash).gte("created_at", since);
  if ((mine.count ?? 0) >= PER_IP_PER_DAY) return out({ ok: false, message: "You have sent enough files for today. Please try again tomorrow." }, 429);
  const all = await db.from("review_uploads").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((all.count ?? 0) >= ALL_PER_DAY) return out({ ok: false, message: "Too many uploads right now. Please try again later." }, 429);

  const path = `p/${randomBytes(16).toString("hex")}.${ext}`;
  const { data, error } = await db.storage.from("review-media").createSignedUploadUrl(path);
  if (error || !data) return out({ ok: false, message: "Could not start the upload." }, 500);
  await db.from("review_uploads").insert({ ip_hash: hash });
  return out({ ok: true, path, token: data.token });
}

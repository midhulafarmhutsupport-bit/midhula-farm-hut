import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { PRODUCTS, slugify } from "@/lib/data";
import { serviceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";
const KINDS = new Set(["view", "like", "unlike", "dwell", "nosearch"]);
const STATIC = new Set(PRODUCTS.map((p) => slugify(p.name)));
const MAX_EVENTS = 12, MAX_PER_10_MIN = 120, MAX_ALL_10_MIN = 6000;
const done = (status = 204) => new NextResponse(null, { status, headers: { "Cache-Control": "no-store" } });

// Slugs of products the owner added in the admin panel (cached for 5 minutes).
let custom: { at: number; set: Set<string> } = { at: 0, set: new Set() };
async function knownSlug(slug: string, db: NonNullable<ReturnType<typeof serviceClient>>) {
  if (STATIC.has(slug)) return true;
  if (Date.now() - custom.at > 5 * 60 * 1000) {
    const r = await db.from("products").select("slug").eq("is_custom", true);
    custom = { at: Date.now(), set: new Set(((r.data ?? []) as { slug: string }[]).map((x) => x.slug)) };
  }
  return custom.set.has(slug);
}

// Anonymous visit statistics: which fish were opened or liked, for how long, and searches that found nothing.
// It never throws at the visitor and never stores a name, phone number or IP address.
export async function POST(req: Request) {
  const origin = req.headers.get("origin"), host = req.headers.get("host");
  if (origin) { try { if (new URL(origin).host !== host) return done(403); } catch { return done(403); } }
  const db = serviceClient();
  if (!db) return done();

  let body: { events?: unknown };
  try { const raw = await req.text(); if (raw.length > 2500) return done(413); body = JSON.parse(raw); } catch { return done(400); }
  const list = Array.isArray(body.events) ? body.events.slice(0, MAX_EVENTS) : [];
  if (!list.length) return done();

  const ua = req.headers.get("user-agent") || "";
  if (/bot|crawl|spider|headless|preview/i.test(ua)) return done(); // keep search engines and link previews out of the numbers
  const fwd = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const day = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const salt = process.env.LEAD_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const visitor = createHash("sha256").update(`${salt}|${fwd}|${ua}|${day}`).digest("hex").slice(0, 24); // changes every day, cannot be reversed
  const device = /mobile|android|iphone/i.test(ua) ? "mobile" : "desktop";

  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const mine = await db.from("product_events").select("id", { count: "exact", head: true }).eq("visitor", visitor).gte("created_at", since);
  if ((mine.count ?? 0) >= MAX_PER_10_MIN) return done(429);
  const all = await db.from("product_events").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((all.count ?? 0) >= MAX_ALL_10_MIN) return done(429);

  const rows: { kind: string; product_slug: string | null; seconds: number | null; term: string | null; device: string; visitor: string }[] = [];
  for (const e of list as { k?: unknown; s?: unknown; t?: unknown; q?: unknown }[]) {
    if (!e || typeof e.k !== "string" || !KINDS.has(e.k)) continue;
    let slug: string | null = null, seconds: number | null = null, term: string | null = null;
    if (e.k === "nosearch") {
      term = typeof e.q === "string" ? e.q.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40) : "";
      if (term.length < 2 || /\d{6,}/.test(term)) continue; // no searches that look like phone numbers
    } else {
      if (typeof e.s !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.s) || e.s.length > 80 || !(await knownSlug(e.s, db))) continue;
      slug = e.s;
      if (e.k === "dwell") { const n = Number(e.t); if (!Number.isFinite(n) || n < 1) continue; seconds = Math.min(600, Math.round(n)); }
    }
    rows.push({ kind: e.k, product_slug: slug, seconds, term, device, visitor });
  }
  if (rows.length) await db.from("product_events").insert(rows);
  return done();
}

import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { PRODUCTS, slugify } from "@/lib/data";
import { serviceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";
const SOURCES = new Set(["card", "info", "floating", "nav", "footer", "reel"]);
const MAX_PER_10_MIN = 30;
const MAX_ALL_10_MIN = 300;
const NAMES = new Map(PRODUCTS.map((p) => [slugify(p.name), p.name]));
const done = (status = 204) => new NextResponse(null, { status, headers: { "Cache-Control": "no-store" } });

// Records that a visitor tapped an order button. It never throws at the visitor: tracking must not break ordering.
export async function POST(req: Request) {
  // Only accept calls made from this site's own pages.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin) { try { if (new URL(origin).host !== host) return done(403); } catch { return done(403); } }

  const db = serviceClient();
  if (!db) return done();

  let body: { slug?: unknown; source?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > 400) return done(413);
    body = JSON.parse(raw);
  } catch { return done(400); }

  const source = typeof body.source === "string" && SOURCES.has(body.source) ? body.source : "other";
  let slug: string | null = null, name: string | null = null;
  if (typeof body.slug === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(body.slug) && body.slug.length <= 80) {
    slug = body.slug;
    name = NAMES.get(slug) ?? null;
    if (!name) {
      const r = await db.from("products").select("name").eq("slug", slug).eq("published", true).maybeSingle();
      if (r.data?.name) name = r.data.name; else slug = null; // unknown product: ignore the slug
    }
  }

  // On Vercel these headers are set by the platform and cannot be forged by the visitor.
  const fwd = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const salt = process.env.LEAD_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const ip_hash = createHash("sha256").update(salt + fwd).digest("hex").slice(0, 32); // the real IP is never stored

  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const c = await db.from("leads").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gte("created_at", since);
  if ((c.count ?? 0) >= MAX_PER_10_MIN) return done(429);
  const all = await db.from("leads").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((all.count ?? 0) >= MAX_ALL_10_MIN) return done(429); // overall ceiling, so a flood cannot bury real leads

  const device = /mobile|android|iphone/i.test(req.headers.get("user-agent") || "") ? "mobile" : "desktop";
  await db.from("leads").insert({ product_slug: slug, product_name: name, source, device, ip_hash });
  return done();
}

import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { PRODUCTS, slugify } from "@/lib/data";
import { serviceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";
const SOURCES = new Set(["card", "info", "floating", "nav", "footer", "reel", "preview", "offer", "update"]);
const MAX_PER_10_MIN = 30;
const MAX_ALL_10_MIN = 300;
const CATS = new Map(PRODUCTS.map((p) => [slugify(p.name), p.cat]));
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

  let body: { slug?: unknown; source?: unknown; variant?: unknown; page?: unknown; offer?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > 400) return done(413);
    body = JSON.parse(raw);
  } catch { return done(400); }

  const source = typeof body.source === "string" && SOURCES.has(body.source) ? body.source : "other";
  let slug: string | null = null, name: string | null = null, category: string | null = null;
  if (typeof body.slug === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(body.slug) && body.slug.length <= 80) {
    slug = body.slug;
    name = NAMES.get(slug) ?? null;
    category = CATS.get(slug) ?? null;
    if (!name) {
      const r = await db.from("products").select("name,cat").eq("slug", slug).eq("published", true).maybeSingle();
      if (r.data?.name) { name = r.data.name; category = r.data.cat ?? null; } else slug = null; // unknown product: ignore the slug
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

  // An offer enquiry: the offer is looked up on the server so the lead carries its real name, never text from the browser.
  let offerId: string | null = null, offerName: string | null = null;
  if (typeof body.offer === "string" && /^[0-9a-f-]{36}$/.test(body.offer)) {
    const o = await db.from("offers").select("id,title").eq("id", body.offer).eq("active", true).eq("draft", false).maybeSingle();
    if (o.data) { offerId = o.data.id; offerName = o.data.title; name = "Offer: " + o.data.title; category = "Offer"; }
  }
  const variant = typeof body.variant === "string" && slug ? body.variant.replace(/[^\p{L}\p{N} +.&-]/gu, "").trim().slice(0, 40) || null : null;
  const page = typeof body.page === "string" && /^\/[\w\-/]{0,58}$/.test(body.page) ? body.page : null;
  // Same visitor tapping the same product + option again within 30 minutes is one enquiry, counted, not a new lead.
  const dupSince = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  let dq = db.from("leads").select("id,enquiries").eq("ip_hash", ip_hash).eq("source", source).gte("created_at", dupSince).order("created_at", { ascending: false }).limit(1);
  dq = slug ? dq.eq("product_slug", slug) : dq.is("product_slug", null);
  dq = offerId ? dq.eq("offer_id", offerId) : dq.is("offer_id", null);
  dq = variant ? dq.eq("variant", variant) : dq.is("variant", null);
  const dup = (await dq).data?.[0];
  if (dup) { await db.from("leads").update({ enquiries: (dup.enquiries ?? 1) + 1, last_enquiry_at: new Date().toISOString() }).eq("id", dup.id); return done(); }
  const device = /mobile|android|iphone/i.test(req.headers.get("user-agent") || "") ? "mobile" : "desktop";
  await db.from("leads").insert({ offer_id: offerId, offer_name: offerName, product_slug: slug, product_name: name, category, variant, page, source, device, ip_hash });
  return done();
}

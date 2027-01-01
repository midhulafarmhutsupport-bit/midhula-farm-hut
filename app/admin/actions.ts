"use server";
import { cleanTickLook } from "@/lib/offerTypes";
import { cleanLive } from "@/lib/liveStyle";
import { cleanTicker } from "@/lib/tickerStyle";
import { cleanTheme } from "@/lib/theme";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { cookies, headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { userClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";
import { hasAuthEnv, SUPABASE_ANON, SUPABASE_URL } from "@/lib/supabase/env";
import { CATEGORIES, PRODUCTS, slugify } from "@/lib/data";
import { allCategories } from "@/lib/admin/categories";

/** "Male | 150" per line; price optional (blank = ask), "| out" marks it unavailable. */
function parseVariants(t: string) {
  return t.split(/\n+/).slice(0, 12).flatMap((l) => {
    const [n, pr, st] = l.split("|").map((x) => x.trim());
    if (!n) return [];
    const price = pr ? Number(pr.replace(/[₹,\s]/g, "")) : NaN;
    return [{ name: n.slice(0, 40), price: Number.isFinite(price) && price > 0 ? price : null, avail: /out|sold/i.test(st ?? "") ? "out_of_stock" : "in_stock" }];
  });
}
const AVAIL = ["in_stock", "few_left", "out_of_stock", "coming_soon"];
const STATIC = new Set(PRODUCTS.map((p) => slugify(p.name)));
const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const money = (f: FormData, k: string) => { const v = str(f, k, 12); if (!v) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 1000000 ? Math.round(n * 100) / 100 : NaN; };
const whole = (f: FormData, k: string) => { const v = str(f, k, 8); if (!v) return null; const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= 100000 ? n : NaN; };
const back = (path: string, msg: string, bad = false): never => redirect(`${path}${path.includes("?") ? "&" : "?"}${bad ? "err" : "ok"}=${encodeURIComponent(msg)}`);

export async function login(_: { error?: string }, f: FormData): Promise<{ error?: string }> {
  if (!hasAuthEnv()) return { error: "The admin panel is not connected to Supabase yet." };
  const email = str(f, "email", 200), password = String(f.get("password") ?? "").slice(0, 200);
  await new Promise((r) => setTimeout(r, 600)); // slows down password guessing; Supabase also rate-limits sign-ins
  const sb = userClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { error: "Wrong email or password." }; // same message either way, so attackers learn nothing
  redirect("/admin");
}

export async function verifyMfa(_: { error?: string }, f: FormData): Promise<{ error?: string }> {
  const code = str(f, "code", 8).replace(/\s/g, "");
  const sb = userClient();
  const { data: fl } = await sb.auth.mfa.listFactors();
  const factor = fl?.totp?.[0];
  if (!factor) return { error: "No authenticator is set up for this account." };
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { error: "That code is not right. Try the newest one." };
  redirect("/admin");
}

export async function logout() {
  await userClient().auth.signOut();
  redirect("/admin/login");
}

/** The fish ticked for a mixed pack: valid slugs only, no repeats, never the pack itself, at most 12. Null when none. */
function mixSlugs(f: FormData, self: string): string[] | null {
  const l = [...new Set(f.getAll("mix").map((x) => String(x)).filter((x) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x) && x.length <= 80 && x !== self))].slice(0, 12);
  return l.length ? l : null;
}
export async function saveProduct(f: FormData) {
  const me = await requireAdmin();
  const slug = str(f, "slug", 80);
  const back_ = "/admin/products" + (str(f, "ret", 100) ? "?" + str(f, "ret", 100) : "");
  const sb = userClient();
  const { data: existing } = await sb.from("products").select("slug,is_custom,arrival_at").eq("slug", slug).maybeSingle();
  if (!STATIC.has(slug) && !existing?.is_custom) return back(back_, "Unknown product", true);
  const price = money(f, "price"), offer = money(f, "offer_price"), stock = whole(f, "stock");
  if ([price, offer, stock].some((v) => typeof v === "number" && Number.isNaN(v))) return back(back_, "Enter valid numbers", true);
  if (price !== null && offer !== null && offer > price) return back(back_, "Offer price must be lower than the price", true);
  const availability = str(f, "availability", 20);
  if (!AVAIL.includes(availability)) return back(back_, "Bad availability", true);
  const cat = str(f, "cat", 30);
  if (cat && !(await allCategories()).some((c) => c.key === cat)) return back(back_, "Unknown type", true);
  const mode = f.has("pricing_mode") ? str(f, "pricing_mode", 10) : null;
  if (mode && !["ask", "fixed", "variants"].includes(mode)) return back(back_, "Bad pricing mode", true);
  const variants = f.has("variants_text") ? parseVariants(str(f, "variants_text", 800)) : null;
  if (mode === "fixed" && price === null) return back(back_, "Fixed price needs a price", true);
  if (mode === "variants" && !(variants?.length)) return back(back_, "Add at least one option, e.g. Male | 150", true);
  const sold = f.has("sold_as") ? str(f, "sold_as", 6) : null;
  if (sold !== null && !["", "piece", "pair", "pack"].includes(sold)) return back(back_, "Bad quantity type", true);
  const qtyList = f.has("qty_text") ? Array.from(new Set(str(f, "qty_text", 60).split(/[,\s]+/).map((x) => Math.round(Number(x))).filter((n) => Number.isFinite(n) && n >= 1 && n <= 999))).slice(0, 8) : null;
  let nm: string | null | undefined;
  if (f.has("name")) { nm = str(f, "name", 80) || null; if (!nm && existing?.is_custom) return back(back_, "A product needs a name", true); }
  const row = {
    slug, price, offer_price: offer, stock, availability,
    ...(nm !== undefined ? { name: nm } : {}),
    ...(sold !== null ? { sold_as: sold, qty_custom: f.get("qty_custom") === "on" } : {}),
    ...(qtyList ? { qty_options: qtyList } : {}),
    ...(mode ? { pricing_mode: mode } : {}),
    ...(variants ? { variants } : {}),
    ...(cat ? { cat } : {}),
    ...(f.has("description") ? { description: str(f, "description", 1000) || null } : {}),
    ...(f.has("seo_title") ? { seo_title: str(f, "seo_title", 70) || null, seo_description: str(f, "seo_description", 170) || null } : {}),
    ...(f.has("brand") ? { brand: str(f, "brand", 60) || null } : {}),
    ...(f.has("card_only_f") ? { card_only: f.get("card_only") === "on" } : {}),
    ...(f.has("arrival_f") ? { arrival_at: f.get("new_arrival") === "on" ? (existing as { arrival_at?: string | null } | null)?.arrival_at ?? new Date().toISOString() : null } : {}),
    ...(f.has("mix_f") ? { mix_slugs: mixSlugs(f, slug) } : {}),
    ...(f.has("pack_size") ? { pack_size: str(f, "pack_size", 40) || null } : {}),
    ...(f.has("specs") ? { specs: str(f, "specs", 800) || null } : {}),
    published: f.get("published") === "on", show_price: f.get("show_price") === "on" ? null : false, updated_by: me.id,
  };
  const { error } = await sb.from("products").upsert(row, { onConflict: "slug" });
  if (error) return back(back_, "Could not save", true);
  if (f.has("fav_f")) {
    // Customer Favourites is a list in the home page settings; the tick adds or removes this product there.
    const { cleanCollections } = await import("@/lib/homeCollections");
    const { data: st } = await sb.from("settings").select("home_collections").eq("id", 1).maybeSingle();
    const c = cleanCollections((st as { home_collections?: unknown } | null)?.home_collections), on = f.get("fav") === "on", has = c.favs.slugs.includes(slug);
    if (on && !has && c.favs.slugs.length >= 12) return back(back_, "Saved, but Customer Favourites already has 12 products. Remove one first.", true);
    if (on !== has) await sb.from("settings").update({ home_collections: { ...c, favs: { ...c.favs, slugs: on ? [...c.favs.slugs, slug] : c.favs.slugs.filter((x) => x !== slug) } } }).eq("id", 1);
  }
  revalidatePath("/");
  return back(back_, "Saved " + slug);
}

const sniff = (b: Uint8Array) =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "jpg" :
  b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? "png" :
  b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 ? "webp" : null;

async function uploadImage(slug: string, file: File): Promise<string | { error: string }> {
  if (file.size > 4 * 1024 * 1024) return { error: "Photo is bigger than 4 MB" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniff(bytes); // real content check, not the file name or the browser's claim
  if (!ext) return { error: "Only JPG, PNG or WebP photos" };
  const path = `${slug}-${randomBytes(6).toString("hex")}.${ext}`;
  const type = ext === "jpg" ? "image/jpeg" : ext === "png" ? "image/png" : "image/webp";
  const { error } = await userClient().storage.from("product-images").upload(path, bytes, { contentType: type, upsert: false });
  return error ? { error: "Upload failed" } : path;
}

export async function addProduct(f: FormData) {
  const me = await requireAdmin();
  const name = str(f, "name", 80), cat = str(f, "cat", 30);
  const slug = slugify(name).slice(0, 80);
  const R = "/admin/products";
  if (!name || !slug) return back(R, "Enter a name", true);
  if (!(await allCategories()).some((c) => c.key === cat)) return back(R, "Pick a category", true);
  if (STATIC.has(slug)) return back(R, "That product already exists. Edit it in the list.", true);
  const price = money(f, "price"), stock = whole(f, "stock");
  if ([price, stock].some((v) => typeof v === "number" && Number.isNaN(v))) return back(R, "Enter valid numbers", true);
  const { error } = await userClient().from("products").insert({
    slug, is_custom: true, name, cat, price, pricing_mode: price ? "fixed" : "ask", stock, description: str(f, "description", 1000) || null, brand: str(f, "brand", 60) || null, card_only: f.get("card_only") === "on", pack_size: str(f, "pack_size", 40) || null, specs: str(f, "specs", 800) || null,
    arrival_at: f.get("new_arrival") === "on" ? new Date().toISOString() : null,
    availability: "in_stock", published: true, updated_by: me.id,
  });
  if (error) return back(R, error.code === "23505" ? "That product already exists" : "Could not add", true);
  revalidatePath("/");
  return back(R, "Added " + name + ". Now add its photos from the list below.");
}

const MAX_PHOTOS = 6;
// One photo per call (the browser shrinks it first), so each request stays well under Vercel's upload limit.
export async function uploadProductPhoto(f: FormData): Promise<{ ok?: boolean; error?: string }> {
  const me = await requireAdmin();
  const slug = str(f, "slug", 80);
  const sb = userClient();
  const { data: ex } = await sb.from("products").select("slug,is_custom").eq("slug", slug).maybeSingle();
  if (!STATIC.has(slug) && !ex?.is_custom) return { error: "Unknown product" };
  const file = f.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo" };
  const { count } = await sb.from("product_photos").select("id", { count: "exact", head: true }).eq("slug", slug);
  if ((count ?? 0) >= MAX_PHOTOS) return { error: `A product can have up to ${MAX_PHOTOS} uploaded photos. Delete one first.` };
  const up = await uploadImage(slug, file);
  if (typeof up !== "string") return { error: up.error };
  const { error } = await sb.from("product_photos").insert({ slug, path: up, created_by: me.id });
  if (error) { await sb.storage.from("product-images").remove([up]); return { error: "Could not save the photo" }; }
  revalidatePath("/");
  return { ok: true };
}

export async function deleteProductPhoto(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), R = "/admin/products" + (str(f, "ret", 100) ? "?" + str(f, "ret", 100) : "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return back(R, "Bad request", true);
  const sb = userClient();
  const { data: row } = await sb.from("product_photos").select("path").eq("id", id).maybeSingle();
  if (!row) return back(R, "Photo not found", true);
  const { error } = await sb.from("product_photos").delete().eq("id", id);
  if (error) return back(R, "Could not delete", true);
  await sb.storage.from("product-images").remove([row.path]);
  revalidatePath("/");
  return back(R, "Photo deleted");
}

export async function deleteCustomProduct(f: FormData) {
  await requireAdmin({ owner: true });
  const slug = str(f, "slug", 80);
  const sb = userClient();
  const { data: ex } = await sb.from("products").select("is_custom,image_path").eq("slug", slug).maybeSingle();
  if (!ex?.is_custom) return back("/admin/products", "Only products you added can be deleted. Hide the others instead.", true);
  await sb.from("products").delete().eq("slug", slug).eq("is_custom", true);
  if (ex.image_path) await sb.storage.from("product-images").remove([ex.image_path]);
  const { data: ph } = await sb.from("product_photos").select("path").eq("slug", slug);
  if (ph?.length) { await sb.storage.from("product-images").remove(ph.map((x) => x.path)); await sb.from("product_photos").delete().eq("slug", slug); }
  revalidatePath("/");
  return back("/admin/products", "Deleted");
}

/** Owner only: deletes activity entries older than the chosen number of days, and records that it did. */
export async function deleteOldActivity(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const days = Number(str(f, "days", 4)), R = "/admin/activity";
  if (![30, 60, 90, 180, 365].includes(days)) return back(R, "Choose how old", true);
  const svc = serviceClient();
  if (!svc) return back(R, "The server key is missing on Vercel", true);
  const before = new Date(Date.now() - days * 864e5).toISOString();
  const { count, error } = await svc.from("audit_log").delete({ count: "exact" }).lt("at", before);
  if (error) return back(R, "Could not delete", true);
  await svc.from("audit_log").insert({ user_id: me.id, action: "audit.cleanup", detail: { older_than_days: days, deleted: count ?? 0 } });
  return back(R, `${count ?? 0} old entr${count === 1 ? "y" : "ies"} deleted`);
}

/** Delete, hide, show or restore many products at once. Delete is owner only: products you added are erased for good, built-in ones are marked deleted (Restore brings them back). Hide only takes a product off the website. */
export async function bulkProducts(f: FormData) {
  const op = str(f, "op", 8), R = "/admin/products" + (str(f, "ret", 100) ? "?" + str(f, "ret", 100) : "");
  if (!["delete", "hide", "show", "restore"].includes(op)) return back(R, "Bad request", true);
  const me = await requireAdmin(op === "delete" ? { owner: true } : undefined);
  const slugs = [...new Set(f.getAll("slug").map((x) => String(x).slice(0, 80)))].filter((x) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x)).slice(0, 300);
  if (!slugs.length) return back(R, "Tick the products first", true);
  const sb = userClient();
  const { data: rows } = await sb.from("products").select("slug,is_custom,image_path").in("slug", slugs);
  const have = new Map((rows ?? []).map((r) => [r.slug as string, r as { slug: string; is_custom: boolean; image_path: string | null }]));
  let gone = 0, hidden = 0, shown = 0;
  for (const slug of slugs) {
    const r = have.get(slug);
    if (!STATIC.has(slug) && !r?.is_custom) continue;
    if (op === "delete" && r?.is_custom) {
      await sb.from("products").delete().eq("slug", slug).eq("is_custom", true);
      if (r.image_path) await sb.storage.from("product-images").remove([r.image_path]);
      const { data: ph } = await sb.from("product_photos").select("path").eq("slug", slug);
      if (ph?.length) { await sb.storage.from("product-images").remove(ph.map((x) => x.path)); await sb.from("product_photos").delete().eq("slug", slug); }
      gone++; continue;
    }
    if (op === "delete" || op === "restore") {
      // A built-in product can't be erased from the code, so it is marked deleted: off the website and out of this list until restored.
      const { error } = await sb.from("products").upsert({ slug, deleted: op === "delete", published: op === "restore", updated_by: me.id }, { onConflict: "slug" });
      if (!error) { if (op === "delete") gone++; else shown++; }
      continue;
    }
    const pub = op === "show";
    const { error } = await sb.from("products").upsert({ slug, published: pub, updated_by: me.id }, { onConflict: "slug" });
    if (!error) { if (pub) shown++; else hidden++; }
  }
  revalidatePath("/"); revalidatePath("/admin/products");
  const bits = [gone && `${gone} deleted`, hidden && `${hidden} hidden from the website`, shown && `${shown} shown on the website`].filter(Boolean);
  return back(R, bits.length ? bits.join(", ") : "Nothing changed", !bits.length);
}

export async function saveLead(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), R = "/admin/leads" + (str(f, "ret", 100) ? "?" + str(f, "ret", 100) : "");
  const status = str(f, "status", 12);
  if (!/^[0-9a-f-]{36}$/.test(id) || !["new", "contacted", "won", "lost"].includes(status)) return back(R, "Bad request", true);
  const fu = str(f, "follow_up", 10);
  const { error } = await userClient().from("leads").update({
    status, note: str(f, "note", 1000) || null, follow_up: /^\d{4}-\d{2}-\d{2}$/.test(fu) ? fu : null,
    contact_name: str(f, "contact_name", 80) || null, contact_phone: str(f, "contact_phone", 20).replace(/[^0-9+ ]/g, "") || null,
  }).eq("id", id);
  if (error) return back(R, "Could not save", true);
  return back(R, "Saved");
}

export async function saveSettings(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const R = "/admin/settings";
  const whatsapp = str(f, "whatsapp", 20).replace(/[^0-9]/g, "");
  if (!/^[0-9]{10,15}$/.test(whatsapp)) return back(R, "WhatsApp number must be digits with country code, e.g. 918129120437", true);
  const template = str(f, "message_template", 500);
  if (!template.includes("{product}")) return back(R, "The message must contain {product}", true);
  const button = str(f, "order_button_text", 30);
  if (!button) return back(R, "Button text is empty", true);
  const yt = f.has("youtube_url") ? str(f, "youtube_url", 300) : "";
  if (yt && !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+$/i.test(yt)) return back(R, "The YouTube link must start with https://www.youtube.com/ or https://youtu.be/", true);
  const { error } = await userClient().from("settings").update({
    whatsapp, message_template: template, order_button_text: button,
    show_prices: f.get("show_prices") === "on", enquiry_only: f.get("enquiry_only") === "on", floating_whatsapp: f.get("floating_whatsapp") === "on",
    announcement: str(f, "announcement", 200) || null, ...(f.has("youtube_url") ? { youtube_url: yt || null } : {}), updated_by: me.id,
  }).eq("id", 1);
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Settings saved. The public site updates within a minute.");
}

export async function addCategory(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/products";
  const label = str(f, "label", 40), blurb = str(f, "blurb", 80);
  const key = slugify(label).slice(0, 30).replace(/-+$/, "");
  if (!label || !key) return back(R, "Enter a type name", true);
  if (CATEGORIES.some((c) => c.key.toLowerCase() === key || slugify(c.label) === key)) return back(R, "That type already exists", true);
  const { error } = await userClient().from("categories").insert({ key, label, blurb: blurb || null });
  if (error) return back(R, error.code === "23505" ? "That type already exists" : "Could not add the type", true);
  revalidatePath("/");
  return back(R, "Added type " + label + ". Add products to it so it shows on the website.");
}

export async function renameCategory(f: FormData) {
  await requireAdmin();
  const key = str(f, "key", 30), label = str(f, "label", 40), blurb = str(f, "blurb", 80);
  if (!label) return back("/admin/products", "Enter a name", true);
  const { data, error } = await userClient().from("categories").update({ label, blurb: blurb || null }).eq("key", key).select("key");
  if (error || !data?.length) return back("/admin/products", "Could not save (built-in types cannot be renamed)", true);
  revalidatePath("/");
  return back("/admin/products", "Type updated");
}

export async function deleteCategory(f: FormData) {
  await requireAdmin({ owner: true });
  const key = str(f, "key", 30), R = "/admin/products";
  const sb = userClient();
  const { count } = await sb.from("products").select("slug", { count: "exact", head: true }).eq("cat", key);
  if (count) return back(R, "Move or delete the products in this type first", true);
  const { error } = await sb.from("categories").delete().eq("key", key);
  if (error) return back(R, "Could not delete", true);
  revalidatePath("/");
  return back(R, "Type deleted");
}

// ---------- passwords ----------
const pw = (f: FormData, k: string) => String(f.get(k) ?? "").slice(0, 72);
function weak(p: string, email = ""): string | null {
  if (p.length < 12) return "Use at least 12 characters.";
  if (new Set(p).size < 5 || /^\d+$/.test(p)) return "That password is too simple. Mix different letters, numbers and symbols.";
  if (/(password|passw0rd|qwerty|asdfgh|12345|abcdef|letmein|welcome|admin|midhula|fishfarm)/i.test(p)) return "That password is too easy to guess. Use a few unrelated words and numbers.";
  const local = email.split("@")[0].toLowerCase();
  if (local.length >= 4 && p.toLowerCase().includes(local)) return "The password must not contain the email name.";
  return null;
}
// Where the reset email sends people back to. Never taken from request headers when the host can name it itself.
const siteOrigin = () => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const h = headers(); return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
};

// Forgot password: always the same answer, so nobody can use this to find out which emails have accounts.
export async function forgotPassword(_: { ok?: string; error?: string }, f: FormData): Promise<{ ok?: string; error?: string }> {
  if (!hasAuthEnv()) return { error: "The admin panel is not connected to Supabase yet." };
  const email = str(f, "email", 200), t0 = Date.now();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) await userClient().auth.resetPasswordForEmail(email, { redirectTo: siteOrigin() + "/admin/auth/callback" });
  await new Promise((r) => setTimeout(r, Math.max(0, 2500 - (Date.now() - t0)))); // same answer time whether or not the email exists
  return { ok: "If that email has an admin account, a reset link is on its way. Open it in this same browser. Check Spam too." };
}

export async function setNewPassword(_: { error?: string }, f: FormData): Promise<{ error?: string }> {
  // Only reachable through the emailed link: the callback sets this short-lived cookie after the one-time code is accepted.
  if (cookies().get("mfh_recovery")?.value !== "1") redirect("/admin/login?e=link");
  const sb = userClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/admin/login");
  const a = pw(f, "password"), b = pw(f, "confirm");
  if (a !== b) return { error: "The two passwords are not the same." };
  const w = weak(a, data.user.email ?? ""); if (w) return { error: w };
  const { error } = await sb.auth.updateUser({ password: a });
  if (error) return { error: error.message.includes("different") ? "Choose a password you have not used before." : "Could not change the password. Try the reset link again." };
  cookies().delete("mfh_recovery");
  await sb.auth.signOut({ scope: "others" }); // anyone else signed in with the old password is logged out
  redirect("/admin?ok=" + encodeURIComponent("Password changed"));
}

export async function changePassword(_: { ok?: string; error?: string }, f: FormData): Promise<{ ok?: string; error?: string }> {
  await requireAdmin();
  const sb = userClient();
  const { data } = await sb.auth.getUser();
  const email = data.user?.email ?? "";
  const cur = pw(f, "current"), a = pw(f, "password"), b = pw(f, "confirm");
  if (a !== b) return { error: "The two new passwords are not the same." };
  const w = weak(a, email); if (w) return { error: w };
  await new Promise((r) => setTimeout(r, 600)); // slows down guessing of the current password
  // Prove the person knows the current password, so a borrowed open browser cannot change it.
  // A separate stateless client is used so this check does not replace the signed-in session (keeps two-step sign-in intact).
  const probe = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: e1 } = await probe.auth.signInWithPassword({ email, password: cur });
  if (e1) return { error: "The current password is not right." };
  const { error } = await sb.auth.updateUser({ password: a });
  if (error) return { error: error.message.includes("different") ? "Choose a password you have not used before." : "Could not change the password." };
  await sb.auth.signOut({ scope: "others" });
  return { ok: "Password changed. Other devices were signed out." };
}

// ---------- team (owner only; uses the service key, so every action re-checks the owner first) ----------
const TEAM = "/admin/team";
async function logTeam(svc: NonNullable<ReturnType<typeof serviceClient>>, by: string, action: string, detail: Record<string, unknown>) {
  await svc.from("audit_log").insert({ user_id: by, action, detail });
}
async function ownerCount(svc: NonNullable<ReturnType<typeof serviceClient>>) {
  const { count } = await svc.from("admin_users").select("user_id", { count: "exact", head: true }).eq("role", "owner");
  return count ?? 0;
}

export async function addTeamUser(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const svc = serviceClient(); if (!svc) return back(TEAM, "Server key missing", true);
  const email = str(f, "email", 120).toLowerCase(), role = str(f, "role", 10), password = pw(f, "password");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return back(TEAM, "Enter a valid email", true);
  if (!["owner", "staff"].includes(role)) return back(TEAM, "Pick a role", true);
  const w = weak(password, email); if (w) return back(TEAM, w, true);
  const { data, error } = await svc.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) return back(TEAM, error?.message.toLowerCase().includes("already") ? "That email already has an account" : "Could not create the user", true);
  const { error: e2 } = await svc.from("admin_users").insert({ user_id: data.user.id, role });
  if (e2) { await svc.auth.admin.deleteUser(data.user.id); return back(TEAM, "Could not give access", true); }
  await logTeam(svc, me.id, "team.add", { email, role });
  return back(TEAM, `Added ${email} as ${role}. Give them the password in person or on a call, and ask them to change it from Account.`);
}

export async function setTeamRole(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const svc = serviceClient(); if (!svc) return back(TEAM, "Server key missing", true);
  const id = str(f, "id", 40), role = str(f, "role", 10);
  if (!/^[0-9a-f-]{36}$/.test(id) || !["owner", "staff"].includes(role)) return back(TEAM, "Bad request", true);
  if (role === "staff" && (await ownerCount(svc)) <= 1) {
    const { data: t } = await svc.from("admin_users").select("role").eq("user_id", id).maybeSingle();
    if (t?.role === "owner") return back(TEAM, "There must always be at least one owner", true);
  }
  const { error } = await svc.from("admin_users").update({ role }).eq("user_id", id);
  if (error) return back(TEAM, "Could not change the role", true);
  await logTeam(svc, me.id, "team.role", { id, role });
  return back(TEAM, "Role updated");
}

export async function resetTeamPassword(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const svc = serviceClient(); if (!svc) return back(TEAM, "Server key missing", true);
  const id = str(f, "id", 40), password = pw(f, "password");
  if (!/^[0-9a-f-]{36}$/.test(id)) return back(TEAM, "Bad request", true);
  const { data: u } = await svc.auth.admin.getUserById(id);
  if (!u.user) return back(TEAM, "User not found", true);
  const { data: t } = await svc.from("admin_users").select("user_id").eq("user_id", id).maybeSingle();
  if (!t) return back(TEAM, "That user is not on the team", true);
  const w = weak(password, u.user.email ?? ""); if (w) return back(TEAM, w, true);
  const { error } = await svc.auth.admin.updateUserById(id, { password });
  if (error) return back(TEAM, "Could not change the password", true);
  await logTeam(svc, me.id, "team.password", { id });
  return back(TEAM, "New password set. Tell them in person or on a call.");
}

export async function removeTeamUser(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const svc = serviceClient(); if (!svc) return back(TEAM, "Server key missing", true);
  const id = str(f, "id", 40);
  if (!/^[0-9a-f-]{36}$/.test(id)) return back(TEAM, "Bad request", true);
  if (id === me.id) return back(TEAM, "You cannot remove yourself", true);
  const { data: t } = await svc.from("admin_users").select("role").eq("user_id", id).maybeSingle();
  if (!t) return back(TEAM, "That user is not on the team", true);
  if (t.role === "owner" && (await ownerCount(svc)) <= 1) return back(TEAM, "There must always be at least one owner", true);
  const { error } = await svc.auth.admin.deleteUser(id);
  if (error) return back(TEAM, "Could not remove the user", true);
  await logTeam(svc, me.id, "team.remove", { id });
  return back(TEAM, "User removed");
}

export async function setReviewStatus(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), status = str(f, "status", 10), R = "/admin/reviews";
  if (!/^[0-9a-f-]{36}$/.test(id) || !["approved", "hidden", "pending"].includes(status)) return back(R, "Bad request", true);
  const { error } = await userClient().from("reviews").update({ status }).eq("id", id); // only the status can be changed, never the words
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, status === "approved" ? "Review is now on the website" : status === "hidden" ? "Review hidden" : "Moved back to waiting");
}

export async function deleteReview(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), R = "/admin/reviews";
  if (!/^[0-9a-f-]{36}$/.test(id)) return back(R, "Bad request", true);
  const sb = userClient();
  const { data: old } = await sb.from("reviews").select("media").eq("id", id).maybeSingle();
  await sb.from("reviews").delete().eq("id", id);
  const files = ((old?.media ?? []) as { p: string }[]).map((m) => m.p).filter((p) => /^(p|a)\/[0-9a-f]{32}\.[a-z0-9]{3,4}$/.test(p));
  if (files.length) await sb.storage.from("review-media").remove(files);
  revalidatePath("/");
  return back(R, "Deleted");
}

// ---- Editable pages (About, Privacy, Refund and return, ...) ----
export async function savePage(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/pages";
  const slug = str(f, "slug", 60), title = str(f, "title", 100), body = String(f.get("body") ?? "").replace(/\r/g, "").trim().slice(0, 20000);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return back(R, "Bad page address", true);
  if (title.length < 2) return back(R, "Give the page a title", true);
  if (!body) return back(R, "The page text cannot be empty", true);
  const sort = Number(str(f, "sort_order", 5)); const sort_order = Number.isInteger(sort) && sort >= 0 && sort <= 1000 ? sort : 100;
  const { error } = await userClient().from("site_pages").upsert({ slug, title, body, published: f.get("published") === "on", in_footer: f.get("in_footer") === "on", sort_order, updated_by: me.id }, { onConflict: "slug" });
  if (error) return back(R, "Could not save the page", true);
  revalidatePath("/"); revalidatePath(`/p/${slug}`); revalidatePath("/sitemap.xml");
  return back(R, "Saved " + title + ". It shows on the website within a minute.");
}

export async function addPage(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/pages";
  const title = str(f, "title", 100);
  const slug = slugify(title).slice(0, 60).replace(/-+$/, "");
  if (title.length < 2 || !slug) return back(R, "Enter a page title", true);
  const { data: ex } = await userClient().from("site_pages").select("slug").eq("slug", slug).maybeSingle();
  if (ex) return back(R, "A page with that name already exists", true);
  const { error } = await userClient().from("site_pages").insert({ slug, title, body: "Write the page text here.", published: false, in_footer: true, sort_order: 100, updated_by: me.id });
  if (error) return back(R, "Could not add the page", true);
  return back(R, "Added " + title + ". Write its text, tick Show on website, and save.");
}

export async function deletePage(f: FormData) {
  await requireAdmin({ owner: true });
  const R = "/admin/pages", slug = str(f, "slug", 60);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return back(R, "Bad request", true);
  await userClient().from("site_pages").delete().eq("slug", slug);
  revalidatePath("/"); revalidatePath(`/p/${slug}`); revalidatePath("/sitemap.xml");
  return back(R, "Removed. A standard page goes back to its original text; a page you added is deleted.");
}

// ---------- Instagram reels ----------
import { parseInstagram } from "@/lib/reels";
const reelNames = (f: FormData) => Array.from(new Set(String(f.get("names") ?? "").split(/[,\n]/).map((x) => x.trim().replace(/\s+/g, " ").slice(0, 60)).filter((x) => x.length >= 2))).slice(0, 6);
const reelSlugs = (f: FormData) => Array.from(new Set(f.getAll("fish").map((x) => String(x)).filter((x) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x)))).slice(0, 12);

export async function addReel(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/reels";
  const p = parseInstagram(str(f, "url", 300));
  if (!p) return back(R, "That does not look like an Instagram reel or post link. Copy the link from Instagram (it has /reel/ or /p/ in it).", true);
  const { data: ex } = await userClient().from("reels").select("id").eq("code", p.code).maybeSingle();
  if (ex) return back(R, "That video is already added", true);
  const { error } = await userClient().from("reels").insert({ code: p.code, kind: p.kind, title: str(f, "title", 120), product_slugs: reelSlugs(f), extra_names: reelNames(f), published: true, updated_by: me.id });
  if (error) return back(R, "Could not add the video", true);
  revalidatePath("/");
  return back(R, "Added. It shows on the website within a minute.");
}

export async function saveReel(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/reels", id = str(f, "id", 40);
  if (!/^[0-9a-f-]{36}$/.test(id)) return back(R, "Bad request", true);
  const { error } = await userClient().from("reels").update({ title: str(f, "title", 120), product_slugs: reelSlugs(f), extra_names: reelNames(f), published: f.get("published") === "on", pinned: f.get("pinned") === "on", updated_by: me.id }).eq("id", id);
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Saved. It shows on the website within a minute.");
}

export async function deleteReel(f: FormData) {
  await requireAdmin();
  const R = "/admin/reels", id = str(f, "id", 40);
  if (!/^[0-9a-f-]{36}$/.test(id)) return back(R, "Bad request", true);
  const { data: old } = await userClient().from("reels").select("video_path").eq("id", id).maybeSingle();
  await userClient().from("reels").delete().eq("id", id);
  if (old?.video_path) await userClient().storage.from("reel-videos").remove([old.video_path]);
  revalidatePath("/");
  return back(R, "Removed from the website.");
}

import { syncInstagram } from "@/lib/instagram";
export async function saveInstagram(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/reels";
  const mx = Number(str(f, "ig_max", 4)); const ig_max = Number.isInteger(mx) && mx >= 0 && mx <= 20 ? mx : 8;
  const reels_order = str(f, "reels_order", 8) === "manual" ? "manual" : "latest";
  const { error } = await userClient().from("settings").update({ ig_sync: f.get("ig_sync") === "on", ig_auto_publish: f.get("ig_auto_publish") === "on", show_reels: f.get("show_reels") === "on", ig_max, reels_order, updated_by: me.id }).eq("id", 1);
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Saved.");
}

export async function syncNow() {
  await requireAdmin();
  const r = await syncInstagram({ force: true });
  revalidatePath("/");
  return back("/admin/reels", r.message, !r.ok);
}

export async function saveSections(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const R = "/admin/settings";
  const { error } = await userClient().from("settings").update({ show_reels: f.get("show_reels") === "on", show_reviews: f.get("show_reviews") === "on", show_follow: f.get("show_follow") === "on", show_how: f.get("show_how") === "on", show_ticker: f.get("show_ticker") === "on", show_offers: f.get("show_offers") === "on", show_blog: f.get("show_blog") === "on", updated_by: me.id }).eq("id", 1);
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Saved. The website updates within a minute.");
}

// Reel video file: the browser uploads the mp4 straight to storage (too big for a server action), then tells us the file name.
export async function setReelVideo(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), path = str(f, "path", 120);
  if (!/^[A-Za-z0-9._-]{5,120}$/.test(path)) return { error: "Bad file name" };
  const sb = userClient();
  const { data: old } = await sb.from("reels").select("video_path").eq("id", id).maybeSingle();
  const { error } = await sb.from("reels").update({ video_path: path }).eq("id", id);
  if (error) return { error: "Could not save" };
  if (old?.video_path && old.video_path !== path) await sb.storage.from("reel-videos").remove([old.video_path]);
  revalidatePath("/");
  return { ok: true };
}
export async function removeReelVideo(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), sb = userClient();
  const { data: old } = await sb.from("reels").select("video_path").eq("id", id).maybeSingle();
  await sb.from("reels").update({ video_path: null }).eq("id", id);
  if (old?.video_path) await sb.storage.from("reel-videos").remove([old.video_path]);
  revalidatePath("/");
  return back("/admin/reels", "Video removed.");
}

// ---------- Homepage text blocks ----------
import { parseWhy, parseGood, parseFaq, DEFAULT_TEXT, type BlockKey } from "@/lib/blocks";
export async function saveHeadings(f: FormData) {
  await requireAdmin();
  const R = "/admin/blocks";
  const { HEADING_DEFS, cleanHeadings } = await import("@/lib/headings");
  const raw: Record<string, { title: string; sub: string; hideTitle: boolean; off: boolean }> = {};
  for (const d of HEADING_DEFS) raw[d.key] = { title: str(f, "t_" + d.key, 80), sub: str(f, "s_" + d.key, 200), hideTitle: f.get("h_" + d.key) === "on", off: f.get("o_" + d.key) === "on" };
  const { error } = await userClient().from("settings").update({ headings: cleanHeadings(raw) }).eq("id", 1);
  if (error) return back(R, "Could not save the headings", true);
  revalidatePath("/");
  return back(R, "Headings saved. They show on the website within a minute.");
}
export async function saveBlock(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/blocks", key = str(f, "key", 10) as BlockKey;
  if (!["why", "good", "faq"].includes(key)) return back(R, "Bad request", true);
  const body = String(f.get("body") ?? "").replace(/\r/g, "").trim().slice(0, 8000);
  const ok = key === "why" ? parseWhy(body).length : key === "good" ? parseGood(body).length : parseFaq(body).length;
  if (!body || !ok) return back(R, "I could not read any entries in that text. Please follow the format shown above the box.", true);
  const { error } = await userClient().from("site_blocks").upsert({ key, body, updated_by: me.id }, { onConflict: "key" });
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Saved. It shows on the website within a minute.");
}
export async function resetBlock(f: FormData) {
  await requireAdmin();
  const key = str(f, "key", 10) as BlockKey;
  if (key in DEFAULT_TEXT) await userClient().from("site_blocks").delete().eq("key", key);
  revalidatePath("/");
  return back("/admin/blocks", "Back to the original text.");
}

// ---------- Add a real customer's review (with their permission) ----------
export async function addReview(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/reviews";
  const name = str(f, "name", 40), place = str(f, "place", 40), body = String(f.get("body") ?? "").replace(/\s+/g, " ").trim().slice(0, 600);
  const rating = Number(str(f, "rating", 2)), source = str(f, "source", 20);
  const on = str(f, "reviewed_on", 10);
  if (f.get("consent") !== "on") return back(R, "Please tick the box to confirm this is a real customer's review and that they agreed to it.", true);
  if (name.length < 2) return back(R, "Enter the customer's name", true);
  if (body.length < 10) return back(R, "The review text must be at least 10 letters", true);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return back(R, "Choose a rating from 1 to 5", true);
  if (!["whatsapp", "instagram", "youtube", "google", "in person"].includes(source)) return back(R, "Choose where the customer sent it", true);
  const media = str(f, "media", 400).split(",").filter((p) => /^a\/[0-9a-f]{32}\.webp$/.test(p)).slice(0, 4).map((p) => ({ p, t: "image" }));
  const d = /^\d{4}-\d{2}-\d{2}$/.test(on) && new Date(on) <= new Date() ? on : null;
  const { error } = await userClient().from("reviews").insert({ name, place: place || null, rating, body, status: "approved", source, added_by: me.id, reviewed_on: d, media });
  if (error) return back(R, "Could not save the review", true);
  revalidatePath("/");
  return back(R, "Review added. It is on the website now.");
}

// ---------- Offers (moving news bar + offer posts) ----------
const OFFER_IMG = /^[A-Za-z0-9._-]{5,100}\.(webp|jpg|jpeg|png)$/;
const OFFER_VID = /^offers\/[0-9a-f]{32}\.(mp4|webm)$/;
const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;
const dateOrNull = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
export async function saveOffer(f: FormData) {
  const me = await requireAdmin();
  const R = "/admin/offers", id = str(f, "id", 40);
  const title = str(f, "title", 80), body = str(f, "body", 300), price = str(f, "price_label", 30), badge = str(f, "badge", 24);
  const wa_text = str(f, "wa_text", 200), ticker_text = str(f, "ticker_text", 120);
  const image = str(f, "image_path", 100), video = str(f, "video_path", 100), starts_on = dateOrNull(str(f, "starts_on", 10)), ends_on = dateOrNull(str(f, "ends_on", 10));
  const slugs = Array.from(new Set(str(f, "product_slugs", 700).split(",").map((x) => x.trim()).filter((x) => SLUG.test(x)))).slice(0, 6);
  if (title.length < 2) return back(R, "Please write a title for the offer", true);
  if (image && !OFFER_IMG.test(image)) return back(R, "That picture name is not valid. Upload it again.", true);
  if (video && !OFFER_VID.test(video)) return back(R, "That video name is not valid. Upload it again.", true);
  if (starts_on && ends_on && ends_on < starts_on) return back(R, "The end date is before the start date", true);
  const layout = str(f, "layout", 10), availability = str(f, "availability", 10), so = Number(str(f, "sort_order", 4));
  if (!["auto", "featured", "grid", "banner"].includes(layout)) return back(R, "Bad layout", true);
  if (!["", "few_left", "sold_out"].includes(availability)) return back(R, "Bad availability", true);
  const highlights = str(f, "highlights_text", 400).split("\n").map((ln) => { const [v, ...l] = ln.split("|"); return { v: (v ?? "").trim().slice(0, 14), l: l.join("|").trim().slice(0, 24) }; }).filter((h) => h.v || h.l).slice(0, 4);
  const chips = str(f, "chips_text", 600).split(/[\n,]/).map((c) => c.trim().slice(0, 64)).filter(Boolean).slice(0, 6);
  const tkOn = f.get("tk_on") === "on", tkG = f.get("tk_grad") === "on", ticker_look = cleanTickLook(tkOn ? { color: str(f, "tk_color", 7), color2: tkG ? str(f, "tk_color2", 7) : "", color3: tkG && f.get("tk_c3on") === "on" ? str(f, "tk_color3", 7) : "", angle: Number(str(f, "tk_angle", 3)), weight: str(f, "tk_weight", 3), italic: f.get("tk_italic") === "on", glow: f.get("tk_glow") === "on", shadow: f.get("tk_shadow") === "on" } : {});
  const row = { ticker_look, highlights, chips, badge_text: str(f, "badge_text", 20), show_countdown: f.get("show_countdown") === "on", show_discount: f.get("show_discount") === "on", draft: f.get("draft") === "on", original_price_label: str(f, "original_price_label", 30), details: str(f, "details", 1500), layout, availability, sort_order: Number.isFinite(so) ? Math.max(0, Math.min(999, Math.round(so))) : 0,
    title, body, price_label: price, badge, wa_text, ticker_text, image_path: image || null, video_path: video || null, product_slugs: slugs, starts_on, ends_on,
    in_ticker: f.get("in_ticker") === "on", active: f.get("active") === "on", pinned: f.get("pinned") === "on", updated_by: me.id };
  const sb = userClient();
  if (id) {
    const { data: old } = await sb.from("offers").select("image_path,video_path").eq("id", id).maybeSingle();
    const { error } = await sb.from("offers").update(row).eq("id", id);
    if (error) return back(R, "Could not save the offer", true);
    if (old?.image_path && old.image_path !== row.image_path) await sb.storage.from("offer-images").remove([old.image_path]);
    if (old?.video_path && old.video_path !== row.video_path) await sb.storage.from("reel-videos").remove([old.video_path]);
  } else {
    const { error } = await sb.from("offers").insert(row);
    if (error) return back(R, "Could not save the offer", true);
  }
  revalidatePath("/");
  return back(R, id ? "Offer saved." : "Offer added.");
}
// Fast actions for the offers list: they answer straight away (no page reload), the screen updates itself.
const UUID = /^[0-9a-f-]{36}$/;
export async function setOffersActive(ids: string[], on: boolean): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const list = (Array.isArray(ids) ? ids : []).filter((x) => UUID.test(x)).slice(0, 200);
  if (!list.length) return { ok: false, error: "Nothing selected" };
  const { error } = await userClient().from("offers").update({ active: on }).in("id", list);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}
/** Saves the order of the offers: the list is in the order they should show (1st, 2nd, 3rd...). Each entry also says if it is in the "Put first" group. */
export async function reorderOffers(order: { id: string; pinned: boolean }[]): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const list = (Array.isArray(order) ? order : []).filter((x) => x && UUID.test(String(x.id))).slice(0, 200);
  if (!list.length) return { ok: false, error: "Nothing to save" };
  const sb = userClient();
  for (let i = 0; i < list.length; i++) {
    const { error } = await sb.from("offers").update({ sort_order: i, pinned: !!list[i].pinned }).eq("id", list[i].id);
    if (error) return { ok: false, error: "Could not save the order" };
  }
  revalidatePath("/"); revalidatePath("/offers");
  return { ok: true };
}
export async function deleteOffers(ids: string[]): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const list = (Array.isArray(ids) ? ids : []).filter((x) => UUID.test(x)).slice(0, 200);
  if (!list.length) return { ok: false, error: "Nothing selected" };
  const sb = userClient();
  const { data: old } = await sb.from("offers").select("image_path,video_path").in("id", list);
  const { error } = await sb.from("offers").delete().in("id", list);
  if (error) return { ok: false, error: "Could not delete" };
  const imgs = (old ?? []).map((o) => o.image_path).filter(Boolean) as string[], vids = (old ?? []).map((o) => o.video_path).filter(Boolean) as string[];
  if (imgs.length) await sb.storage.from("offer-images").remove(imgs);
  if (vids.length) await sb.storage.from("reel-videos").remove(vids);
  revalidatePath("/");
  return { ok: true };
}
export async function saveTickerStyle(raw: unknown): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const { error } = await userClient().from("settings").update({ ticker_style: cleanTicker(raw) }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

// Fast review actions: answer straight away (no page reload); the review card updates itself.
export async function reviewStatusFast(id: string, status: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id) || !["approved", "hidden", "pending"].includes(status)) return { ok: false, error: "Bad request" };
  const { error } = await userClient().from("reviews").update({ status }).eq("id", id);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}
export async function reviewDeleteFast(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Bad request" };
  const sb = userClient();
  const { data: old } = await sb.from("reviews").select("media").eq("id", id).maybeSingle();
  const { error } = await sb.from("reviews").delete().eq("id", id);
  if (error) return { ok: false, error: "Could not delete" };
  const files = ((old?.media ?? []) as { p: string }[]).map((m) => m.p).filter((p) => /^(p|a)\/[0-9a-f]{32}\.[a-z0-9]{3,4}$/.test(p));
  if (files.length) await sb.storage.from("review-media").remove(files);
  revalidatePath("/");
  return { ok: true };
}
export async function saveTheme(raw: unknown): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const { error } = await userClient().from("settings").update({ theme: cleanTheme(raw) }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

// ---- Blog ----
const cleanTags = (v: string) => Array.from(new Set(v.split(",").map((t) => t.trim().toLowerCase().slice(0, 30)).filter(Boolean))).slice(0, 12);
export async function savePost(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), R = "/admin/blog";
  const title = str(f, "title", 140), body = String(f.get("body") ?? "").replace(/\r/g, "").trim().slice(0, 60000);
  if (title.length < 3) return back(id ? `${R}/${id}` : `${R}/new`, "Give the post a title", true);
  const intent = str(f, "intent", 10); // draft | publish
  const status = intent === "publish" ? "published" : "draft";
  if (status === "published" && body.length < 20) return back(id ? `${R}/${id}` : `${R}/new`, "Write the post text before publishing", true);
  const cover = str(f, "cover_path", 120);
  const dateRaw = str(f, "published_at", 40);
  const d = dateRaw ? new Date(dateRaw + "T00:00:00+05:30") : null;
  const published_at = d && !isNaN(d.getTime()) ? d.toISOString() : null;
  const row: Record<string, unknown> = {
    title, excerpt: str(f, "excerpt", 300), body, cover_path: /^blog-[a-f0-9]{32}\.webp$/.test(cover) ? cover : null,
    category: str(f, "category", 40), tags: cleanTags(String(f.get("tags") ?? "")), status,
    published_at: status === "published" ? (published_at ?? new Date().toISOString()) : published_at,
    seo_title: str(f, "seo_title", 70), seo_description: str(f, "seo_description", 170), updated_at: new Date().toISOString(),
  };
  const sb = userClient();
  let slug = "";
  if (id) {
    const { data: cur } = await sb.from("posts").select("slug,cover_path").eq("id", id).maybeSingle();
    if (!cur) return back(R, "Post not found", true);
    slug = cur.slug;
    const { error } = await sb.from("posts").update(row).eq("id", id);
    if (error) return back(`${R}/${id}`, "Could not save the post", true);
    if (cur.cover_path && cur.cover_path !== row.cover_path) await sb.storage.from("offer-images").remove([cur.cover_path]);
  } else {
    const base = slugify(title).slice(0, 70).replace(/-+$/, "") || "post";
    slug = base;
    for (let i = 2; i < 30; i++) { const { data: ex } = await sb.from("posts").select("id").eq("slug", slug).maybeSingle(); if (!ex) break; slug = `${base}-${i}`; }
    const { data, error } = await sb.from("posts").insert({ ...row, slug }).select("id").single();
    if (error || !data) return back(`${R}/new`, "Could not save the post", true);
    revalidatePath("/"); revalidatePath("/blog"); revalidatePath("/sitemap.xml");
    return back(`${R}/${data.id}`, status === "published" ? "Published. It is on the website now." : "Saved as a draft. Visitors cannot see it.");
  }
  revalidatePath("/"); revalidatePath("/blog"); revalidatePath(`/blog/${slug}`); revalidatePath("/sitemap.xml");
  return back(`${R}/${id}`, status === "published" ? "Published. It is on the website now." : "Saved as a draft. Visitors cannot see it.");
}
export async function setPostStatus(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), to = str(f, "to", 10) === "publish" ? "published" : "draft";
  const sb = userClient();
  const { data: cur } = await sb.from("posts").select("slug,published_at,body").eq("id", id).maybeSingle();
  if (!cur) return back("/admin/blog", "Post not found", true);
  if (to === "published" && (cur.body ?? "").length < 20) return back("/admin/blog", "Write the post text before publishing", true);
  const { error } = await sb.from("posts").update({ status: to, published_at: to === "published" ? (cur.published_at ?? new Date().toISOString()) : cur.published_at, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return back("/admin/blog", "Could not change the post", true);
  revalidatePath("/"); revalidatePath("/blog"); revalidatePath(`/blog/${cur.slug}`); revalidatePath("/sitemap.xml");
  return back("/admin/blog", to === "published" ? "Published" : "Unpublished. It is now a draft.");
}
export async function duplicatePost(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), sb = userClient();
  const { data: c } = await sb.from("posts").select("title,excerpt,body,category,tags,seo_title,seo_description").eq("id", id).maybeSingle();
  if (!c) return back("/admin/blog", "Post not found", true);
  // The copy is a private draft with its own slug. The cover is not shared, because deleting one post would remove it from the other.
  const slug = (slugify(c.title).slice(0, 60) || "post") + "-copy-" + randomBytes(2).toString("hex");
  const { data: n, error } = await sb.from("posts").insert({ ...c, title: c.title + " (copy)", slug, status: "draft", published_at: null }).select("id").single();
  if (error || !n) return back("/admin/blog", "Could not duplicate", true);
  return back("/admin/blog/" + n.id, "Duplicated as a draft. Add a cover image and edit it.");
}
export async function deletePost(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), sb = userClient();
  const { data: cur } = await sb.from("posts").select("slug,cover_path").eq("id", id).maybeSingle();
  const { error } = await sb.from("posts").delete().eq("id", id);
  if (error) return back("/admin/blog", "Could not delete the post", true);
  if (cur?.cover_path) await sb.storage.from("offer-images").remove([cur.cover_path]);
  revalidatePath("/"); revalidatePath("/blog"); if (cur) revalidatePath(`/blog/${cur.slug}`); revalidatePath("/sitemap.xml");
  return back("/admin/blog", "Post deleted");
}

export async function saveLiveStyle(raw: unknown): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const { error } = await userClient().from("settings").update({ live_style: cleanLive(raw) }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

// ---------- Updates (normal posts and video posts) ----------
const UPD_PLACES = ["bar", "banner", "home", "updates", "popup", "product"];
const istDate = (v: string) => { if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null; const d = new Date(v + ":00+05:30"); return isNaN(d.getTime()) ? null : d.toISOString(); };
export async function saveUpdate(f: FormData) {
  const me = await requireAdmin();
  const id = str(f, "id", 40), R = "/admin/updates", E = id ? `${R}/${id}` : `${R}/new`;
  const title = str(f, "title", 120), excerpt = str(f, "excerpt", 300), body = String(f.get("body") ?? "").replace(/\r/g, "").trim().slice(0, 20000);
  if (title.length < 3) return back(E, "Give the post a title", true);
  const images = str(f, "images", 1200).split(",").map((x) => x.trim()).filter((x) => /^upd-[0-9a-f]{32}\.webp$/.test(x)).slice(0, 10);
  const video = str(f, "video_path", 100), kind = str(f, "kind", 6) === "video" ? "video" : "post";
  if (video && !/^updates\/[0-9a-f]{32}\.(mp4|webm)$/.test(video)) return back(E, "That video name is not valid. Upload it again.", true);
  const product = str(f, "product_slug", 90), place = f.getAll("placements").map(String).filter((x) => UPD_PLACES.includes(x));
  if (product && !SLUG.test(product)) return back(E, "Bad product", true);
  const linkKind = ["none", "whatsapp", "url"].includes(str(f, "link_kind", 10)) ? str(f, "link_kind", 10) : "whatsapp";
  const linkUrl = str(f, "link_url", 300);
  if (linkKind === "url" && !/^https:\/\/[^\s]+$/.test(linkUrl)) return back(E, "The link must start with https://", true);
  let publish_at = istDate(str(f, "publish_at", 20)); const expires_at = istDate(str(f, "expires_at", 20));
  const intent = str(f, "intent", 10);
  if (intent !== "draft" && !(excerpt || body || images.length || video)) return back(E, "Add some text, a picture or a video before publishing", true);
  if (intent === "schedule" && (!publish_at || Date.parse(publish_at) <= Date.now())) return back(E, "Pick a future date and time to schedule", true);
  if (intent === "publish" && !publish_at) publish_at = new Date().toISOString();
  if (publish_at && expires_at && Date.parse(expires_at) <= Date.parse(publish_at)) return back(E, "The expiry is before the start", true);
  const pr = Number(str(f, "priority", 4));
  const row: Record<string, unknown> = {
    kind, title, excerpt, body, images, video_path: video || null, product_slug: product || null,
    status: intent === "draft" ? "draft" : "published", publish_at, expires_at, priority: Number.isFinite(pr) ? Math.max(0, Math.min(999, Math.round(pr))) : 0,
    featured: f.get("featured") === "on", placements: place.length ? place : ["updates"], show_desktop: f.get("show_desktop") === "on", show_mobile: f.get("show_mobile") === "on",
    link_kind: linkKind, link_url: linkKind === "url" ? linkUrl : null, link_label: str(f, "link_label", 30), updated_at: new Date().toISOString(), updated_by: me.id,
  };
  const sb = userClient();
  let rid = id;
  if (id) {
    const { data: old } = await sb.from("updates").select("images,video_path").eq("id", id).maybeSingle();
    if (!old) return back(R, "Post not found", true);
    const { error } = await sb.from("updates").update(row).eq("id", id);
    if (error) return back(E, "Could not save the post", true);
    const gone = (old.images ?? []).filter((x: string) => !images.includes(x));
    if (gone.length) await sb.storage.from("offer-images").remove(gone);
    if (old.video_path && old.video_path !== row.video_path) await sb.storage.from("reel-videos").remove([old.video_path]);
  } else {
    const base = slugify(title).slice(0, 70).replace(/-+$/, "") || "update";
    let slug = base;
    for (let i = 2; i < 30; i++) { const { data: ex } = await sb.from("updates").select("id").eq("slug", slug).maybeSingle(); if (!ex) break; slug = `${base}-${i}`; }
    const { data, error } = await sb.from("updates").insert({ ...row, slug }).select("id").single();
    if (error || !data) return back(E, "Could not save the post", true);
    rid = data.id;
  }
  revalidatePath("/"); revalidatePath("/updates");
  return back(`${R}/${rid}`, intent === "draft" ? "Draft saved." : intent === "schedule" ? "Scheduled. It goes live at the chosen time." : "Published.");
}
export async function setUpdateStatus(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), to = str(f, "to", 12);
  if (!UUID.test(id) || !["published", "unpublished"].includes(to)) return back("/admin/updates", "Bad request", true);
  const sb = userClient();
  const patch: Record<string, unknown> = { status: to, updated_at: new Date().toISOString() };
  if (to === "published") { const { data: c } = await sb.from("updates").select("publish_at,expires_at").eq("id", id).maybeSingle(); if (!c?.publish_at) patch.publish_at = new Date().toISOString(); if (c?.expires_at && Date.parse(c.expires_at) <= Date.now()) patch.expires_at = null; }
  const { error } = await sb.from("updates").update(patch).eq("id", id);
  if (error) return back("/admin/updates", "Could not change the status", true);
  revalidatePath("/"); revalidatePath("/updates");
  return back("/admin/updates", to === "published" ? "Published." : "Unpublished.");
}
export async function duplicateUpdate(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), sb = userClient();
  const { data: c } = await sb.from("updates").select("*").eq("id", id).maybeSingle();
  if (!c) return back("/admin/updates", "Post not found", true);
  // The copy is a draft with its own slug. Media is not shared, because deleting one post would remove it from the other.
  const slug = (slugify(c.title).slice(0, 60) || "update") + "-copy-" + randomBytes(2).toString("hex");
  const { data: n, error } = await sb.from("updates").insert({ kind: c.kind, title: c.title + " (copy)", excerpt: c.excerpt, body: c.body, product_slug: c.product_slug, placements: c.placements, show_desktop: c.show_desktop, show_mobile: c.show_mobile, link_kind: c.link_kind, link_url: c.link_url, link_label: c.link_label, priority: c.priority, slug, status: "draft" }).select("id").single();
  if (error || !n) return back("/admin/updates", "Could not duplicate", true);
  return back("/admin/updates/" + n.id, "Duplicated as a draft. Add pictures and edit it.");
}
export async function deleteUpdate(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), sb = userClient();
  const { data: c } = await sb.from("updates").select("images,video_path").eq("id", id).maybeSingle();
  const { error } = await sb.from("updates").delete().eq("id", id);
  if (error) return back("/admin/updates", "Could not delete the post", true);
  if (c?.images?.length) await sb.storage.from("offer-images").remove(c.images);
  if (c?.video_path) await sb.storage.from("reel-videos").remove([c.video_path]);
  revalidatePath("/"); revalidatePath("/updates");
  return back("/admin/updates", "Post deleted");
}

const FILE_RE = /^[a-z0-9][a-z0-9._-]{4,120}\.(webp|png|jpg|jpeg)$/i;
/** Aquarium backdrop: the picture shown behind the fish in the live aquarium and on fish cards. path "" = back to the built-in one. */
export async function saveTankBg(path: string, cardPath: string, cards: boolean): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const p = typeof path === "string" ? path.trim() : "", c = typeof cardPath === "string" ? cardPath.trim() : "";
  const okBg = (v: string) => !v || FILE_RE.test(v) || /^builtin:(day-planted|night-planted)$/.test(v);
  if (!okBg(p) || !okBg(c)) return { ok: false, error: "Bad file name" };
  const { error } = await userClient().from("settings").update({ tank_bg: p || null, card_bg: c || null, tank_bg_cards: !!cards }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

/** Extra aquarium pictures visitors can switch to (up to 4). */
export async function saveTankBgs(names: string[]): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!Array.isArray(names) || names.length > 4 || !names.every((n) => typeof n === "string" && /^tank-[a-f0-9]{32}\.webp$/.test(n))) return { ok: false, error: "Bad file name" };
  const { error } = await userClient().from("settings").update({ tank_bgs: names }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

/** The swimming cut-out of one fish (transparent picture made in the browser). path "" removes it. */
export async function setCutout(slug: string, path: string, left: boolean): Promise<{ ok: boolean; error?: string }> {
  const me = await requireAdmin();
  if (typeof slug !== "string" || !SLUG.test(slug)) return { ok: false, error: "Bad product" };
  const p = typeof path === "string" ? path.trim() : "";
  if (p && !/^cut-[a-z0-9-]{1,80}-[0-9a-f]{8,32}\.webp$/.test(p)) return { ok: false, error: "Bad file name" };
  const sb = userClient();
  const { data: ex } = await sb.from("products").select("slug,is_custom").eq("slug", slug).maybeSingle();
  if (!STATIC.has(slug) && !ex?.is_custom) return { ok: false, error: "Unknown product" };
  const patch = { cutout_path: p || null, cutout_left: !!left, updated_by: me.id };
  const { error } = ex ? await sb.from("products").update(patch).eq("slug", slug) : await sb.from("products").insert({ slug, availability: "in_stock", published: true, ...patch });
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

/** Hero banner slider: the whole thing is saved as one checked block. */
export async function saveHero(json: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (typeof json !== "string" || json.length > 30000) return { ok: false, error: "Too much data" };
  let raw: unknown; try { raw = JSON.parse(json); } catch { return { ok: false, error: "Bad data" }; }
  const { cleanHero } = await import("@/lib/hero");
  const h = cleanHero(raw);
  if (h.on && !h.slides.length) return { ok: false, error: "Add at least one slide with a picture, or switch the banner off." };
  const { error } = await userClient().from("settings").update({ hero: h }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

export async function saveCollections(json: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (typeof json !== "string" || json.length > 8000) return { ok: false, error: "Too much data" };
  let raw: unknown; try { raw = JSON.parse(json); } catch { return { ok: false, error: "Bad data" }; }
  const { cleanCollections } = await import("@/lib/homeCollections");
  const { error } = await userClient().from("settings").update({ home_collections: cleanCollections(raw) }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

/** Social links and follower numbers: shown on the home page cards and the footer icons. Empty link = hidden. */
export async function saveSocial(f: FormData) {
  const me = await requireAdmin({ owner: true });
  const R = "/admin/settings";
  const { SOCIAL_KEYS, SOCIAL_HOST, SOCIAL_LABEL, COUNT_RE } = await import("@/lib/socialCfg");
  const out: Record<string, unknown> = {};
  for (const k of SOCIAL_KEYS) {
    const url = str(f, `${k}_url`, 300), count = str(f, `${k}_count`, 12);
    if (url && !SOCIAL_HOST[k].test(url)) return back(R, `${SOCIAL_LABEL[k]}: the link must start with https:// and be on the ${SOCIAL_LABEL[k]} website`, true);
    if (count && !COUNT_RE.test(count)) return back(R, `${SOCIAL_LABEL[k]}: write the number like 1250 or 28.7K+`, true);
    out[k] = { url, count };
  }
  out.posts = "";
  const cUrl = str(f, "credit_url", 300);
  if (cUrl && !/^https:\/\/\S+$/.test(cUrl)) return back(R, "Developer credit: the website link must start with https://", true);
  out.credit = { on: f.get("credit_on") === "on", lead: str(f, "credit_lead", 60), name: str(f, "credit_name", 60), url: cUrl };
  const { GROUP_RE } = await import("@/lib/socialCfg");
  const gUrl = str(f, "group_url", 200).split("?")[0];
  if (gUrl && !GROUP_RE.test(gUrl)) return back(R, "WhatsApp group: paste the invite link that starts with https://chat.whatsapp.com/", true);
  out.group = { on: f.get("group_on") === "on" && !!gUrl, url: gUrl };
  const { error } = await userClient().from("settings").update({ social: out, updated_by: me.id }).eq("id", 1);
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Social media saved");
}

/** Which fish the aquarium shows when the website opens, and how it moves. */
export async function saveAquarium(json: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (typeof json !== "string" || json.length > 4000) return { ok: false, error: "Too much data" };
  let raw: unknown; try { raw = JSON.parse(json); } catch { return { ok: false, error: "Bad data" }; }
  const { cleanAquarium } = await import("@/lib/aquarium");
  const { error } = await userClient().from("settings").update({ aquarium: cleanAquarium(raw) }).eq("id", 1);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

/** Hides (or shows again) a photo that ships with the site, for one product. Nothing is deleted from the project, so it can always be brought back. */
export async function toggleBuiltinPhoto(f: FormData) {
  await requireAdmin();
  const slug = str(f, "slug", 80), src = str(f, "src", 140), R = "/admin/products" + (str(f, "ret", 100) ? "?" + str(f, "ret", 100) : "");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !/^\/(photos|gallery|plants|food|accessories|extra)\/[A-Za-z0-9._-]{1,100}$/.test(src)) return back(R, "Bad request", true);
  const sb = userClient();
  const { data } = await sb.from("settings").select("hidden_media").eq("id", 1).maybeSingle();
  const { cleanHidden } = await import("@/lib/content");
  const cur = cleanHidden(data?.hidden_media), list = cur[slug] ?? [], was = list.includes(src);
  const next = { ...cur, [slug]: was ? list : [...list, src] };
  if (!next[slug].length) delete next[slug];
  const { error } = await sb.from("settings").update({ hidden_media: next }).eq("id", 1);
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Photo deleted");
}

// ---------- Reels: own video uploads, tags with quantity options, order ----------
const VIDEO_RE = /^[A-Za-z0-9._-]{5,120}$/, THUMB_RE = /^rthumb-[a-f0-9]{32}\.webp$/;

/** A video uploaded from the admin, with no Instagram link. It starts as a draft. */
export async function createUploadReel(title: string, videoPath: string, thumbPath: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  const me = await requireAdmin();
  const t = typeof title === "string" ? title.trim().slice(0, 120) : "";
  if (typeof videoPath !== "string" || !VIDEO_RE.test(videoPath) || !/\.(mp4|mov|webm)$/i.test(videoPath)) return { ok: false, error: "Bad file name" };
  if (thumbPath && !THUMB_RE.test(thumbPath)) return { ok: false, error: "Bad thumbnail" };
  const code = "up-" + crypto.randomUUID().replace(/-/g, "").slice(0, 14);
  const { data: first } = await userClient().from("reels").select("sort_order").order("sort_order", { ascending: true }).limit(1).maybeSingle();
  const { data, error } = await userClient().from("reels").insert({ code, kind: "upload", source: "upload", title: t, video_path: videoPath, thumb_path: thumbPath || null, published: false, sort_order: (first?.sort_order ?? 0) - 1, updated_by: me.id }).select("id").single();
  if (error || !data) return { ok: false, error: "Could not save the video" };
  revalidatePath("/");
  return { ok: true, id: data.id };
}

/** Everything about one reel in one save: details, tags with their quantity settings, WhatsApp text. */
export async function saveReelFull(json: string): Promise<{ ok: boolean; error?: string }> {
  const me = await requireAdmin();
  let o: Record<string, unknown>;
  try { o = JSON.parse(json); } catch { return { ok: false, error: "Bad request" }; }
  const id = String(o.id ?? ""); if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Bad request" };
  const { cleanTags } = await import("@/lib/reelTags");
  const tags = cleanTags(o.tags), thumb = typeof o.thumb === "string" ? o.thumb : "";
  if (thumb && !THUMB_RE.test(thumb)) return { ok: false, error: "Bad thumbnail" };
  const row: Record<string, unknown> = {
    title: String(o.title ?? "").trim().slice(0, 120), description: String(o.description ?? "").trim().slice(0, 400),
    published: o.published === true, pinned: o.pinned === true, tags, wa_on: o.waOn !== false, wa_text: String(o.waText ?? "").trim().slice(0, 300),
    product_slugs: tags.filter((t) => t.slug).map((t) => t.slug).slice(0, 12), extra_names: tags.filter((t) => !t.slug).map((t) => t.name).slice(0, 6), updated_by: me.id,
  };
  if (typeof o.thumb === "string") row.thumb_path = thumb || null;
  const { error } = await userClient().from("reels").update(row).eq("id", id);
  if (error) return { ok: false, error: "Could not save" };
  revalidatePath("/");
  return { ok: true };
}

/** Moves one reel one place up or down in the manual order. */
export async function moveReel(id: string, dir: number): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id) || (dir !== 1 && dir !== -1)) return { ok: false, error: "Bad request" };
  const sb = userClient();
  const { data } = await sb.from("reels").select("id,sort_order,created_at").order("sort_order", { ascending: true }).order("created_at", { ascending: false }).limit(500);
  const list = (data ?? []) as { id: string; sort_order: number }[], i = list.findIndex((r) => r.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return { ok: true };
  [list[i], list[j]] = [list[j], list[i]];
  for (let k = 0; k < list.length; k++) if (list[k].sort_order !== k) { const { error } = await sb.from("reels").update({ sort_order: k }).eq("id", list[k].id); if (error) return { ok: false, error: "Could not save the order" }; }
  revalidatePath("/");
  return { ok: true };
}

/** Deletes a reel and its files. Tags live inside the reel, so no catalogue product is touched. */
export async function deleteReelFull(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Bad request" };
  const sb = userClient();
  const { data: old } = await sb.from("reels").select("video_path,thumb_path").eq("id", id).maybeSingle();
  const { error } = await sb.from("reels").delete().eq("id", id);
  if (error) return { ok: false, error: "Could not delete" };
  if (old?.video_path) await sb.storage.from("reel-videos").remove([old.video_path]);
  if (old?.thumb_path) await sb.storage.from("offer-images").remove([old.thumb_path]);
  revalidatePath("/");
  return { ok: true };
}

// ---- Theme editor: draft and publish ----
async function cleanDraft(json: string) {
  if (typeof json !== "string" || json.length > 200000) return null;
  let raw: { ticker?: unknown; hero?: unknown; sections?: unknown }; try { raw = JSON.parse(json); } catch { return null; }
  const [{ cleanHero }, { cleanSections }] = await Promise.all([import("@/lib/hero"), import("@/lib/sections")]);
  return { ticker: cleanTicker(raw?.ticker), hero: cleanHero(raw?.hero), sections: cleanSections(raw?.sections) };
}
export async function saveThemeDraft(json: string): Promise<{ ok: boolean; error?: string; at?: string }> {
  await requireAdmin();
  const d = await cleanDraft(json); if (!d) return { ok: false, error: "Bad data" };
  const at = new Date().toISOString();
  const { error } = await userClient().from("settings").update({ theme_draft: d, theme_draft_at: at }).eq("id", 1);
  return error ? { ok: false, error: "Could not save the draft" } : { ok: true, at };
}
export async function publishTheme(json: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const d = await cleanDraft(json); if (!d) return { ok: false, error: "Bad data" };
  if (d.hero.on && !d.hero.slides.length) return { ok: false, error: "The hero banner is on but has no slides. Add a slide or switch the banner off." };
  const { error } = await userClient().from("settings").update({ ticker_style: d.ticker, hero: d.hero, page_sections: d.sections, theme_draft: null, theme_draft_at: null }).eq("id", 1);
  if (error) return { ok: false, error: "Could not publish" };
  revalidatePath("/"); revalidatePath("/offers");
  return { ok: true };
}

/* ---- customer videos (the slider under Reviews on the home page) ---- */
const RV_PATH = /^(\/happy-customers\/hc-\d{2}\.mp4|rv\/[0-9a-f]{32}\.(mp4|webm))$/;
type RV = { id: string; path: string; pinned: boolean };
const RV_BACK = "/admin/reviews#customer-videos";
async function rvList(): Promise<RV[]> {
  const { data } = await userClient().from("review_videos").select("id,path,pinned,sort_order,created_at").order("pinned", { ascending: false }).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  return (data ?? []) as RV[];
}
export async function addReviewVideos(paths: string[]): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const list = (Array.isArray(paths) ? paths : []).map(String).filter((p) => RV_PATH.test(p)).slice(0, 20);
  if (!list.length) return { ok: false, error: "Nothing to add" };
  const sb = userClient(), { data: last } = await sb.from("review_videos").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  let n = (last?.[0]?.sort_order ?? 0) + 1;
  const { error } = await sb.from("review_videos").insert(list.map((path) => ({ path, sort_order: n++ })));
  if (error) return { ok: false, error: "Could not save the videos" };
  revalidatePath("/"); revalidatePath("/admin/reviews");
  return { ok: true };
}
export async function pinReviewVideo(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40); if (!UUID.test(id)) return back(RV_BACK, "Bad request", true);
  const { error } = await userClient().from("review_videos").update({ pinned: f.get("pin") === "1" }).eq("id", id);
  revalidatePath("/"); revalidatePath("/admin/reviews");
  return back(RV_BACK, error ? "Could not change" : f.get("pin") === "1" ? "Pinned: it now comes first" : "Unpinned", !!error);
}
export async function moveReviewVideo(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40), dir = f.get("dir") === "up" ? -1 : 1; if (!UUID.test(id)) return back(RV_BACK, "Bad request", true);
  const all = await rvList(), i = all.findIndex((v) => v.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= all.length || all[i].pinned !== all[j].pinned) return back(RV_BACK, "Already at the end");
  [all[i], all[j]] = [all[j], all[i]];
  const sb = userClient();
  for (let k = 0; k < all.length; k++) { const { error } = await sb.from("review_videos").update({ sort_order: k + 1 }).eq("id", all[k].id); if (error) return back(RV_BACK, "Could not save the order", true); }
  revalidatePath("/"); revalidatePath("/admin/reviews");
  return back(RV_BACK, "Order saved");
}
export async function deleteReviewVideo(f: FormData) {
  await requireAdmin();
  const id = str(f, "id", 40); if (!UUID.test(id)) return back(RV_BACK, "Bad request", true);
  const sb = userClient(), { data: row } = await sb.from("review_videos").select("path").eq("id", id).maybeSingle();
  const { error } = await sb.from("review_videos").delete().eq("id", id);
  if (error) return back(RV_BACK, "Could not delete", true);
  if (row?.path && !row.path.startsWith("/") && RV_PATH.test(row.path)) await sb.storage.from("reel-videos").remove([row.path]);
  revalidatePath("/"); revalidatePath("/admin/reviews");
  return back(RV_BACK, "Video deleted");
}

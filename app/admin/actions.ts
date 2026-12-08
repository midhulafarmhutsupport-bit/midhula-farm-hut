"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { hasAuthEnv } from "@/lib/supabase/env";
import { CATEGORIES, PRODUCTS, slugify } from "@/lib/data";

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

export async function saveProduct(f: FormData) {
  const me = await requireAdmin();
  const slug = str(f, "slug", 80);
  const back_ = "/admin/products" + (str(f, "ret", 100) ? "?" + str(f, "ret", 100) : "");
  const sb = userClient();
  const { data: existing } = await sb.from("products").select("slug,is_custom").eq("slug", slug).maybeSingle();
  if (!STATIC.has(slug) && !existing?.is_custom) return back(back_, "Unknown product", true);
  const price = money(f, "price"), offer = money(f, "offer_price"), stock = whole(f, "stock");
  if ([price, offer, stock].some((v) => typeof v === "number" && Number.isNaN(v))) return back(back_, "Enter valid numbers", true);
  if (price !== null && offer !== null && offer > price) return back(back_, "Offer price must be lower than the price", true);
  const availability = str(f, "availability", 20);
  if (!AVAIL.includes(availability)) return back(back_, "Bad availability", true);
  const row = {
    slug, price, offer_price: offer, stock, availability,
    published: f.get("published") === "on", show_price: f.get("show_price") === "on" ? null : false, updated_by: me.id,
  };
  const { error } = await sb.from("products").upsert(row, { onConflict: "slug" });
  if (error) return back(back_, "Could not save", true);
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
  if (!CATEGORIES.some((c) => c.key === cat)) return back(R, "Pick a category", true);
  if (STATIC.has(slug)) return back(R, "That product already exists. Edit it in the list.", true);
  const price = money(f, "price"), stock = whole(f, "stock");
  if ([price, stock].some((v) => typeof v === "number" && Number.isNaN(v))) return back(R, "Enter valid numbers", true);
  let image_path: string | null = null;
  const file = f.get("photo");
  if (file instanceof File && file.size > 0) {
    const up = await uploadImage(slug, file);
    if (typeof up !== "string") return back(R, up.error, true);
    image_path = up;
  }
  const { error } = await userClient().from("products").insert({
    slug, is_custom: true, name, cat, price, stock, image_path, description: str(f, "description", 1000) || null,
    availability: "in_stock", published: true, updated_by: me.id,
  });
  if (error) return back(R, error.code === "23505" ? "That product already exists" : "Could not add", true);
  revalidatePath("/");
  return back(R, "Added " + name);
}

export async function setProductPhoto(f: FormData) {
  const me = await requireAdmin();
  const slug = str(f, "slug", 80), R = "/admin/products";
  const sb = userClient();
  const { data: ex } = await sb.from("products").select("slug,is_custom,image_path").eq("slug", slug).maybeSingle();
  if (!STATIC.has(slug) && !ex?.is_custom) return back(R, "Unknown product", true);
  const file = f.get("photo");
  if (!(file instanceof File) || file.size === 0) return back(R, "Choose a photo", true);
  const up = await uploadImage(slug, file);
  if (typeof up !== "string") return back(R, up.error, true);
  const { error } = await sb.from("products").upsert({ slug, image_path: up, updated_by: me.id }, { onConflict: "slug" });
  if (error) return back(R, "Could not save", true);
  if (ex?.image_path) await sb.storage.from("product-images").remove([ex.image_path]);
  revalidatePath("/");
  return back(R, "Photo updated");
}

export async function deleteCustomProduct(f: FormData) {
  await requireAdmin({ owner: true });
  const slug = str(f, "slug", 80);
  const sb = userClient();
  const { data: ex } = await sb.from("products").select("is_custom,image_path").eq("slug", slug).maybeSingle();
  if (!ex?.is_custom) return back("/admin/products", "Only products you added can be deleted. Hide the others instead.", true);
  await sb.from("products").delete().eq("slug", slug).eq("is_custom", true);
  if (ex.image_path) await sb.storage.from("product-images").remove([ex.image_path]);
  revalidatePath("/");
  return back("/admin/products", "Deleted");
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
  const { error } = await userClient().from("settings").update({
    whatsapp, message_template: template, order_button_text: button,
    show_prices: f.get("show_prices") === "on", enquiry_only: f.get("enquiry_only") === "on", floating_whatsapp: f.get("floating_whatsapp") === "on",
    announcement: str(f, "announcement", 200) || null, updated_by: me.id,
  }).eq("id", 1);
  if (error) return back(R, "Could not save", true);
  revalidatePath("/");
  return back(R, "Settings saved. The public site updates within a minute.");
}

import "server-only";
import { serviceClient } from "./supabase/service";
import { parseInstagram } from "./reels";
import { PRODUCTS, slugify } from "./data";

// Reads the farm's latest Instagram reels through Meta's official Instagram Graph API and adds new ones to the website.
// Needs two secrets that live ONLY in Vercel > Settings > Environment Variables (never in code or chat):
//   IG_USER_ID       the Instagram Business account id
//   IG_ACCESS_TOKEN  a long-lived (never-expiring) Page access token
export const igConfigured = () => !!(process.env.IG_USER_ID && process.env.IG_ACCESS_TOKEN);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Finds fish names written in a caption. Longest names first so "Metal black lace ribbon" is not also read as "Metal black". */
function fishInCaption(caption: string, names: { slug: string; name: string }[]): string[] {
  let text = " " + norm(caption) + " ";
  const out: string[] = [];
  for (const n of [...names].sort((a, b) => b.name.length - a.name.length)) {
    const k = " " + norm(n.name) + " ";
    if (k.length < 6) continue;
    if (text.includes(k)) { out.push(n.slug); text = text.split(k).join(" "); }
    if (out.length >= 12) break;
  }
  return out;
}

/** Copies the reel's video file from Instagram into our own storage (Instagram's links expire). Skips files over 50 MB. */
async function copyVideo(db: NonNullable<ReturnType<typeof serviceClient>>, url: string, igId: string): Promise<string | null> {
  if (!/^https:\/\/[^/]*(cdninstagram\.com|fbcdn\.net)\//.test(url)) return null;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  const r = await fetch(url, { signal: ctl.signal, cache: "no-store" }).finally(() => clearTimeout(t));
  if (!r.ok) return null;
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.length < 1000 || buf.length > 50 * 1024 * 1024) return null;
  const path = `ig-${igId.replace(/[^0-9A-Za-z]/g, "").slice(0, 30)}.mp4`;
  const { error } = await db.storage.from("reel-videos").upload(path, buf, { contentType: "video/mp4", upsert: true });
  return error ? null : path;
}

export type SyncResult = { ok: boolean; added: number; message: string };

export async function syncInstagram(opts: { force?: boolean } = {}): Promise<SyncResult> {
  const db = serviceClient();
  if (!db) return { ok: false, added: 0, message: "Database is not connected." };
  const { data: s } = await db.from("settings").select("ig_sync,ig_auto_publish,ig_max,ig_last_sync").eq("id", 1).maybeSingle();
  const note = async (msg: string) => { await db.from("settings").update({ ig_last_sync: new Date().toISOString(), ig_last_status: msg.slice(0, 290) }).eq("id", 1); };
  if (!opts.force) {
    if (!s?.ig_sync) return { ok: true, added: 0, message: "Automatic sync is off." };
    if (s.ig_last_sync && Date.now() - new Date(s.ig_last_sync).getTime() < 20 * 60 * 1000) return { ok: true, added: 0, message: "Checked recently." };
  }
  if (!igConfigured()) { const m = "Not connected yet: add IG_USER_ID and IG_ACCESS_TOKEN in Vercel, then redeploy."; await note(m); return { ok: false, added: 0, message: m }; }
  try {
    const url = new URL(`https://graph.facebook.com/v21.0/${encodeURIComponent(process.env.IG_USER_ID!)}/media`);
    url.searchParams.set("fields", "id,caption,media_type,media_product_type,permalink,timestamp,media_url");
    url.searchParams.set("limit", "25");
    url.searchParams.set("access_token", process.env.IG_ACCESS_TOKEN!);
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(url, { signal: ctl.signal, cache: "no-store" }).finally(() => clearTimeout(t));
    const j: any = await res.json().catch(() => ({}));
    if (!res.ok || j.error) {
      const m = "Instagram said: " + String(j?.error?.message ?? res.status).slice(0, 220) + (j?.error?.code === 190 ? " (the access token is no longer valid, make a new one)" : "");
      await note(m); return { ok: false, added: 0, message: m };
    }
    const media: any[] = (j.data ?? []).filter((m: any) => m.media_type === "VIDEO" || m.media_product_type === "REELS");
    const { data: have } = await db.from("reels").select("ig_id,code");
    const seenIg = new Set((have ?? []).map((r) => r.ig_id).filter(Boolean)), seenCode = new Set((have ?? []).map((r) => r.code));
    const { data: dbp } = await db.from("products").select("name,slug");
    const names = [...PRODUCTS.map((p) => ({ name: p.name, slug: p.slug ?? slugify(p.name) })), ...(dbp ?? []).map((p: any) => ({ name: p.name, slug: p.slug ?? slugify(p.name) }))].filter((x, i, a) => a.findIndex((y) => y.slug === x.slug) === i);
    let added = 0;
    for (const m of media.slice(0, s?.ig_max ?? 8)) {
      const parsed = parseInstagram(String(m.permalink ?? ""));
      if (!parsed || seenIg.has(m.id) || seenCode.has(parsed.code)) continue;
      const caption = String(m.caption ?? "");
      const title = caption.split("\n")[0].replace(/#\S+/g, "").trim().slice(0, 120);
      const { error } = await db.from("reels").insert({ code: parsed.code, kind: parsed.kind, title, product_slugs: fishInCaption(caption, names), published: s?.ig_auto_publish ?? true, source: "instagram", ig_id: m.id, created_at: m.timestamp ?? undefined });
      if (!error) {
        added++;
        const vp = await copyVideo(db, String(m.media_url ?? ""), m.id).catch(() => null);
        if (vp) await db.from("reels").update({ video_path: vp }).eq("ig_id", m.id);
      }
    }
    await note(added ? `Added ${added} new reel${added > 1 ? "s" : ""} from Instagram.` : "Checked Instagram. Nothing new.");
    return { ok: true, added, message: added ? `Added ${added} new reel${added > 1 ? "s" : ""}.` : "Checked Instagram. Nothing new." };
  } catch (e: any) {
    const m = "Could not reach Instagram: " + String(e?.name === "AbortError" ? "timed out" : e?.message ?? e).slice(0, 150);
    await note(m); return { ok: false, added: 0, message: m };
  }
}

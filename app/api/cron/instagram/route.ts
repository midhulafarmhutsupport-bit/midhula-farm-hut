import { NextResponse } from "next/server";
import { syncInstagram } from "@/lib/instagram";
import { revalidatePath } from "next/cache";
import { serviceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

// Called once a day by Vercel Cron (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>"; without that secret set, nobody can call this.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Not allowed", { status: 401 });
  await cleanOrphans().catch(() => {});
  const r = await syncInstagram({ force: false });
  if (r.added) revalidatePath("/");
  return NextResponse.json({ ok: r.ok, added: r.added, message: r.message });
}

// Visitors' files that were uploaded but never attached to a review (a closed form, a failed send) are deleted after a day.
async function cleanOrphans() {
  const db = serviceClient(); if (!db) return;
  const { data: files } = await db.storage.from("review-media").list("p", { limit: 200, sortBy: { column: "created_at", order: "asc" } });
  const old = (files ?? []).filter((f) => f.created_at && Date.now() - Date.parse(f.created_at) > 24 * 3600 * 1000).map((f) => "p/" + f.name);
  if (!old.length) return;
  const { data: rows } = await db.from("reviews").select("media");
  const used = new Set((rows ?? []).flatMap((r) => ((r.media ?? []) as { p: string }[]).map((m) => m.p)));
  const dead = old.filter((p) => !used.has(p));
  if (dead.length) await db.storage.from("review-media").remove(dead);
}

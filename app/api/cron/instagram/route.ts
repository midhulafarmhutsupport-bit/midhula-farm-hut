import { NextResponse } from "next/server";
import { syncInstagram } from "@/lib/instagram";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

// Called once a day by Vercel Cron (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>"; without that secret set, nobody can call this.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Not allowed", { status: 401 });
  const r = await syncInstagram({ force: false });
  if (r.added) revalidatePath("/");
  return NextResponse.json({ ok: r.ok, added: r.added, message: r.message });
}

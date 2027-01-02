import { NextResponse } from "next/server";
import { userClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Starts the short reset session from the tokens in a reset link. The auth server checks both tokens; anything invalid is refused.
export async function POST(req: Request) {
  let b: { access_token?: unknown; refresh_token?: unknown } = {};
  try { b = await req.json(); } catch { /* falls through to the refusal below */ }
  const a = b.access_token, r = b.refresh_token;
  if (typeof a !== "string" || typeof r !== "string" || a.length > 4000 || r.length > 400) return NextResponse.json({ ok: false }, { status: 400 });
  const { data, error } = await userClient().auth.setSession({ access_token: a, refresh_token: r });
  if (error || !data.user) return NextResponse.json({ ok: false }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set("mfh_recovery", "1", { httpOnly: true, secure: true, sameSite: "lax", path: "/admin", maxAge: 600 });
  return res;
}

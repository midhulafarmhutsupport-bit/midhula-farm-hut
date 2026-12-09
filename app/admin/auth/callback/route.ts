import { NextResponse } from "next/server";
import { userClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// The reset email links here with a one-time code. It is swapped for a short session, then the person picks a new password.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code && code.length < 200) {
    const { error } = await userClient().auth.exchangeCodeForSession(code);
    if (!error) {
      const res = NextResponse.redirect(new URL("/admin/reset", url.origin));
      res.cookies.set("mfh_recovery", "1", { httpOnly: true, secure: true, sameSite: "lax", path: "/admin", maxAge: 600 }); // proves the visitor came through the email link
      return res;
    }
  }
  return NextResponse.redirect(new URL("/admin/login?e=link", url.origin));
}

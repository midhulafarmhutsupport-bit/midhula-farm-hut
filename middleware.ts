import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Guards every /admin page: no valid session means redirect to the login. Also refreshes the session cookie.
export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const res = NextResponse.next({ request: req });
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (!url || !anon) return res; // not configured: the pages themselves explain this
  const sb = createServerClient(url, anon, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
    },
  });
  const { data } = await sb.auth.getUser(); // verified with the auth server, not just read from the cookie
  const isLogin = req.nextUrl.pathname === "/admin/login";
  if (!data.user && !isLogin) return NextResponse.redirect(new URL("/admin/login", req.url));
  if (data.user && isLogin) return NextResponse.redirect(new URL("/admin", req.url));
  return res;
}
export const config = { matcher: ["/admin/:path*"] };

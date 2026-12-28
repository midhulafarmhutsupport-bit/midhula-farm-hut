const supa = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const mk = (ancestors) => [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  `img-src 'self' data: blob: ${supa}`,
  `connect-src 'self' ${supa}`,
  `media-src 'self' blob: ${supa}`,
  "frame-src 'self' https://www.youtube-nocookie.com", `frame-ancestors ${ancestors}`, "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join("; ");
const headers = (own) => [
  { key: "Content-Security-Policy", value: mk(own ? "'self'" : "'none'") },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: own ? "SAMEORIGIN" : "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];
/** @type {import('next').NextConfig} */
// When the real domain is set (NEXT_PUBLIC_SITE_URL, e.g. https://www.midhulafarmhut.com), the old vercel.app address and the
// address without www permanently redirect to it, so Google keeps one address only.
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
const SITE_HOST = SITE.replace(/^https?:\/\//, "");
const redirectsToSite = () => {
  if (!SITE_HOST || /\.vercel\.app$/.test(SITE_HOST)) return [];
  const others = ["midhula-farm-hut-cyan.vercel.app", SITE_HOST.startsWith("www.") ? SITE_HOST.slice(4) : "www." + SITE_HOST];
  return others.map((host) => ({ source: "/:path*", has: [{ type: "host", value: host }], destination: SITE + "/:path*", permanent: true }));
};
const nextConfig = { async redirects() { return redirectsToSite(); }, reactStrictMode: true, poweredByHeader: false, experimental: { serverActions: { bodySizeLimit: "4mb" } }, async headers() { return [{ source: "/:dir(photos|plants|food|accessories|extra|gallery|footer|tanks)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] }, { source: "/(logo.png|tank-bg.jpg)", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] }, { source: "/((?!theme-preview).*)", headers: headers(false) }, { source: "/theme-preview/:path*", headers: headers(true) }]; } };
export default nextConfig;

import type { MetadataRoute } from "next";
const AI = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot"];
export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app";
  const r = { allow: "/", disallow: ["/admin", "/api/", "/theme-preview"] };
  return { rules: [{ userAgent: "*", ...r }, ...AI.map((userAgent) => ({ userAgent, ...r }))], sitemap: site + "/sitemap.xml", host: site };
}

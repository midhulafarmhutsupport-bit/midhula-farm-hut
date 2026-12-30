import type { MetadataRoute } from "next";
import { publicPages } from "@/lib/pages";
import { publicPosts } from "@/lib/blog";
import { publicUpdates } from "@/lib/updates";
import { getContent } from "@/lib/content";
import { productSlug } from "@/lib/seo";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app";
  const pages = (await publicPages()).map((p) => ({ url: `${site}/p/${p.slug}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.4 }));
  const prods = (await getContent()).products.map((p) => ({ url: `${site}/product/${productSlug(p)}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.6 }));
  const posts = (await publicPosts()).map((p) => ({ url: `${site}/blog/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: "monthly" as const, priority: 0.5 }));
  const ups = (await publicUpdates(100)).filter((u) => u.placements.includes("updates")).map((u) => ({ url: `${site}/updates/${u.slug}`, lastModified: new Date(u.date), changeFrequency: "weekly" as const, priority: 0.5 }));
  return [{ url: site, lastModified: new Date(), changeFrequency: "weekly", priority: 1 }, { url: `${site}/offers`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 }, { url: `${site}/blog`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 }, { url: `${site}/updates`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 }, ...prods, ...pages, ...posts, ...ups];
}

import type { MetadataRoute } from "next";
import { publicPages } from "@/lib/pages";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app";
  const pages = (await publicPages()).map((p) => ({ url: `${site}/p/${p.slug}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.4 }));
  return [{ url: site, lastModified: new Date(), changeFrequency: "weekly", priority: 1 }, ...pages];
}

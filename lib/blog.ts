import "server-only";
import { serviceClient } from "@/lib/supabase/service";

export type BlogPost = {
  id: string; slug: string; title: string; excerpt: string; body: string;
  cover_image: string | null; category: string; seo_title: string | null;
  seo_description: string | null; published: boolean; created_at: string;
};

export async function getPublishedBlogs(limit = 30): Promise<BlogPost[]> {
  const db = serviceClient();
  if (!db) return [];
  const { data, error } = await db.from("blog_posts").select("*").eq("published", true).order("created_at", { ascending: false }).limit(limit);
  return error ? [] : (data as BlogPost[] ?? []);
}

export async function getBlog(slug: string): Promise<BlogPost | null> {
  const db = serviceClient();
  if (!db) return null;
  const { data, error } = await db.from("blog_posts").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  return error ? null : data as BlogPost | null;
}

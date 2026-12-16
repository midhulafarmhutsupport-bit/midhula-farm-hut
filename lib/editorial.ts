import "server-only";
import { serviceClient } from "@/lib/supabase/service";
export type Reel = { id:string; title:string; reel_url:string; product_slug:string|null };
export type BlogPost = { id:string; slug:string; title:string; excerpt:string|null; body:string; cover_image:string|null; published_at:string|null };
export async function publicReels(): Promise<Reel[]> {
 const sb=serviceClient(); if(!sb) return [];
 const {data}=await sb.from("instagram_reels").select("id,title,reel_url,product_slug").eq("published",true).order("sort_order").order("created_at",{ascending:false}).limit(12);
 return data ?? [];
}
export async function publicBlogs(): Promise<BlogPost[]> {
 const sb=serviceClient(); if(!sb) return [];
 const {data}=await sb.from("blog_posts").select("id,slug,title,excerpt,body,cover_image,published_at").eq("published",true).order("published_at",{ascending:false}).limit(6);
 return data ?? [];
}

import "server-only";
import { serviceClient } from "@/lib/supabase/service";
export type Reel = { id:string; reel_url:string; caption:string; title?:string; product_slug:string|null };
export type BlogPost = { id:string; slug:string; title:string; excerpt:string; body:string; cover_image:string|null; published_at?:string|null; created_at:string };
export async function publicReels():Promise<Reel[]>{
 const sb=serviceClient(); if(!sb)return [];
 const {data:settings}=await sb.from("instagram_sync_settings").select("website_display_enabled").eq("id",1).maybeSingle();
 if(settings?.website_display_enabled===false)return [];
 const {data,error}=await sb.from("instagram_reels").select("id,reel_url,caption,product_slug").eq("published",true).order("media_timestamp",{ascending:false,nullsFirst:false}).order("created_at",{ascending:false}).limit(8);
 return error?[]:(data??[]) as Reel[];
}
export async function publicBlogs():Promise<BlogPost[]>{
 const sb=serviceClient(); if(!sb)return [];
 const {data,error}=await sb.from("blog_posts").select("id,slug,title,excerpt,body,cover_image,created_at").eq("published",true).order("created_at",{ascending:false}).limit(4);
 return error?[]:(data??[]) as BlogPost[];
}

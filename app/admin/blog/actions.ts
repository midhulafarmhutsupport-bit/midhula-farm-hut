"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";

const field=(f:FormData,k:string,n:number)=>String(f.get(k)??"").trim().slice(0,n);
const back=(msg:string,bad=false):never=>redirect("/admin/blog?"+(bad?"err":"ok")+"="+encodeURIComponent(msg));
const slugify=(s:string)=>s.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100);
export async function saveBlog(f:FormData){
 const me=await requireAdmin(); const title=field(f,"title",140), slug=field(f,"slug",100)||slugify(title);
 const body=String(f.get("body")??"").replace(/\\r/g,"").trim().slice(0,30000);
 const excerpt=field(f,"excerpt",320), cover=field(f,"cover_image",500), category=field(f,"category",40)||"Fish Care";
 if(title.length<3||!slug||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return back("Enter a valid title and URL slug",true);
 if(!body) return back("Article text is required",true);
 if(cover && !/^https:\\/\\//i.test(cover)) return back("Cover image must use an https URL",true);
 const row={title,slug,body,excerpt,cover_image:cover||null,category,seo_title:field(f,"seo_title",160)||null,seo_description:field(f,"seo_description",320)||null,published:f.get("published")==="on",updated_by:me.id};
 const sb=userClient(); const id=field(f,"id",40);
 const {error}=id ? await sb.from("blog_posts").update(row).eq("id",id) : await sb.from("blog_posts").insert(row);
 if(error) return back(error.code==="23505"?"That blog URL already exists":"Could not save. Check that the Content Hub SQL has been run.",true);
 revalidatePath("/blog"); revalidatePath("/"); revalidatePath("/sitemap.xml"); revalidatePath("/blog/"+slug);
 back("Saved "+title);
}
export async function deleteBlog(f:FormData){
 await requireAdmin({owner:true}); const id=field(f,"id",40);
 if(!/^[0-9a-f-]{36}$/.test(id)) return back("Invalid article",true);
 const {error}=await userClient().from("blog_posts").delete().eq("id",id);
 if(error) return back("Could not delete article",true);
 revalidatePath("/blog"); back("Article deleted");
}

"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
const val=(f:FormData,k:string,n:number)=>String(f.get(k)??"").trim().slice(0,n);
const back=(m:string,b=false):never=>redirect("/admin/reels?"+(b?"err":"ok")+"="+encodeURIComponent(m));
export async function saveReel(f:FormData){
 const me=await requireAdmin(); const id=val(f,"id",40), title=val(f,"title",100), url=val(f,"reel_url",500), caption=val(f,"caption",180), product=val(f,"product_slug",80);
 if(!/^https:\/\/(www\.)?instagram\.com\/reel\/[A-Za-z0-9_-]+\/?(\?.*)?$/i.test(url)) return back("Enter a valid Instagram Reel URL",true);
 if(product&&!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(product)) return back("Invalid product URL slug",true);
 const row={reel_url:url,caption:caption||title,product_slug:product||null,published:f.get("published")==="on",sort_order:Number(val(f,"sort_order",6))||0,created_by:me.id};
 const sb=userClient(); const q=id?await sb.from("instagram_reels").update(row).eq("id",id):await sb.from("instagram_reels").insert(row);
 if(q.error) return back("Could not save Reel. Check Supabase Content Hub SQL.",true);
 revalidatePath("/"); back("Reel saved");
}
export async function deleteReel(f:FormData){
 await requireAdmin({owner:true}); const id=val(f,"id",40);
 if(!/^[0-9a-f-]{36}$/.test(id)) return back("Invalid Reel",true);
 const {error}=await userClient().from("instagram_reels").delete().eq("id",id);
 if(error) return back("Could not delete Reel",true);
 revalidatePath("/"); back("Reel deleted");
}

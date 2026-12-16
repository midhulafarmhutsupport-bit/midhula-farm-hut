"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";
import { syncInstagramReels } from "@/lib/instagram/sync";
const back=(m:string,b=false):never=>redirect("/admin/reels?"+(b?"err":"ok")+"="+encodeURIComponent(m));
export async function saveInstagramControls(f:FormData){
 const me=await requireAdmin({owner:true});
 const auto=f.get("auto_sync_enabled")==="on";
 const display=f.get("website_display_enabled")==="on";
 const {error}=await userClient().from("instagram_sync_settings").update({auto_sync_enabled:auto,website_display_enabled:display,updated_at:new Date().toISOString(),updated_by:me.id}).eq("id",1);
 if(error)return back("Could not save Instagram controls. Run the latest Content Hub SQL.",true);
 revalidatePath("/");revalidatePath("/admin/reels");return back("Instagram controls saved");
}
export async function syncInstagramNow(){
 await requireAdmin({owner:true});
 let result:{username:string|null;imported:number;syncedAt:string};
 try{result=await syncInstagramReels();}
 catch(e){const message=e instanceof Error?e.message:"Instagram sync failed";const sb=serviceClient();if(sb)await sb.from("instagram_sync_settings").update({last_synced_at:new Date().toISOString(),last_sync_status:"error",last_sync_error:message.slice(0,500)}).eq("id",1);return back(message,true);}
 revalidatePath("/");revalidatePath("/admin/reels");return back(`Synced ${result.imported} Reels from @${result.username||"Instagram"}`);
}

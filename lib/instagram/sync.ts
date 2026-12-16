import "server-only";
import { serviceClient } from "@/lib/supabase/service";

type InstagramMedia = {
 id:string; caption?:string; media_type?:string; media_product_type?:string;
 permalink:string; thumbnail_url?:string; media_url?:string; timestamp?:string;
};
export async function syncInstagramReels(){
 const sb=serviceClient();
 if(!sb) throw new Error("Supabase service configuration is missing.");
 const token=process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
 if(!token) throw new Error("Instagram access token is not configured in Vercel Preview environment variables.");
 const version=(process.env.INSTAGRAM_GRAPH_API_VERSION||"v23.0").trim();
 const settings=await sb.from("instagram_sync_settings").select("*").eq("id",1).single();
 if(settings.error) throw new Error("Instagram sync settings table is missing. Run the latest Content Hub SQL.");
 const accountUrl=new URL(`https://graph.instagram.com/${version}/me`);
 accountUrl.searchParams.set("fields","user_id,username");
 accountUrl.searchParams.set("access_token",token);
 const accountRes=await fetch(accountUrl,{cache:"no-store"});
 const account=await accountRes.json();
 if(!accountRes.ok) throw new Error(account.error?.message||"Could not verify Instagram account.");
 const mediaUrl=new URL(`https://graph.instagram.com/${version}/me/media`);
 mediaUrl.searchParams.set("fields","id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp");
 mediaUrl.searchParams.set("limit","50");
 mediaUrl.searchParams.set("access_token",token);
 const mediaRes=await fetch(mediaUrl,{cache:"no-store"});
 const payload=await mediaRes.json();
 if(!mediaRes.ok) throw new Error(payload.error?.message||"Instagram media request failed.");
 const reels=(payload.data||[]).filter((m:InstagramMedia)=>m.permalink&&(m.media_product_type==="REELS"||m.media_type==="VIDEO"));
 const rows=reels.map((m:InstagramMedia)=>({
  instagram_media_id:m.id,reel_url:m.permalink,caption:(m.caption||"Midhula Farm Hut").slice(0,180),
  source:"instagram_api",media_type:m.media_product_type||m.media_type||"VIDEO",
  thumbnail_url:m.thumbnail_url||m.media_url||null,media_timestamp:m.timestamp||null,published:true
 }));
 if(rows.length){
  const {error}=await sb.from("instagram_reels").upsert(rows,{onConflict:"instagram_media_id",ignoreDuplicates:false});
  if(error) throw new Error("Could not save Instagram Reels to Supabase: "+error.message);
 }
 const now=new Date().toISOString();
 const {error:settingsError}=await sb.from("instagram_sync_settings").update({
  last_synced_at:now,last_sync_status:"success",last_sync_error:null,
  account_username:account.username||null
 }).eq("id",1);
 if(settingsError) throw new Error("Reels synced, but sync status could not be saved.");
 return {username:account.username||null,imported:rows.length,syncedAt:now};
}

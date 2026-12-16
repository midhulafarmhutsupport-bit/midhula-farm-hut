import "server-only";
import { serviceClient } from "@/lib/supabase/service";

type InstagramMedia = {
 id:string; caption?:string; media_type?:string;
 permalink:string; thumbnail_url?:string; media_url?:string; timestamp?:string;
};
export async function syncInstagramReels(){
 const sb=serviceClient();
 if(!sb) throw new Error("Supabase service configuration is missing.");
 const token=process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
 if(!token) throw new Error("Instagram access token is not configured in Vercel Preview environment variables.");
 const version=(process.env.INSTAGRAM_GRAPH_API_VERSION||"v26.0").trim();
 const settings=await sb.from("instagram_sync_settings").select("*").eq("id",1).single();
 if(settings.error) throw new Error("Instagram sync settings table is missing. Run the latest Content Hub SQL.");
 const accountUrl=new URL(`https://graph.instagram.com/${version}/me`);
 accountUrl.searchParams.set("fields","user_id,username,account_type");
 
 const accountRes=await fetch(accountUrl,{cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
 const account=await accountRes.json();
 if(!accountRes.ok) throw new Error(account.error?.message||"Could not verify Instagram account.");
 if(account.account_type && !["Business","Media_Creator"].includes(account.account_type)) throw new Error("This Instagram account is not a Business or Creator account. Switch it to a professional account before connecting.");
 const collected:InstagramMedia[]=[];
 let next:string|null=`https://graph.instagram.com/${version}/me/media?fields=id,media_type,media_url,thumbnail_url,permalink,timestamp,username&limit=50`;
 for(let page=0;next&&page<5;page++){
  const mediaRes=await fetch(next,{cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
  const payload=await mediaRes.json();
  if(!mediaRes.ok) throw new Error(payload.error?.message||"Instagram media request failed.");
  collected.push(...(payload.data||[]));
  next=payload.paging?.next||null;
 }
 const reels=collected.filter((m:InstagramMedia)=>m.permalink&&m.media_type==="VIDEO");
 const rows=reels.map((m:InstagramMedia)=>({
  instagram_media_id:m.id,reel_url:m.permalink,caption:(m.caption||"Midhula Farm Hut").slice(0,180),
  source:"instagram_api",media_type:m.media_type||"VIDEO",
  thumbnail_url:m.thumbnail_url||m.media_url||null,media_timestamp:m.timestamp||null,published:true
 }));
 if(rows.length){
  const {error}=await sb.from("instagram_reels").upsert(rows,{onConflict:"instagram_media_id",ignoreDuplicates:false});
  if(error) throw new Error("Could not save Instagram Reels to Supabase: "+error.message);
 }
 const now=new Date().toISOString();
 const {error:settingsError}=await sb.from("instagram_sync_settings").update({
  last_synced_at:now,last_sync_status:"success",last_sync_error:null,
  account_username:account.username||null,account_type:account.account_type||null
 }).eq("id",1);
 if(settingsError) throw new Error("Reels synced, but sync status could not be saved.");
 return {username:account.username||null,imported:rows.length,syncedAt:now};
}

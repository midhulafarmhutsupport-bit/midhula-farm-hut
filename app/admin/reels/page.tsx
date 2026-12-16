import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { saveReel, deleteReel } from "./actions";
import { saveInstagramControls, syncInstagramNow } from "./settings-actions";
export const dynamic="force-dynamic";
export default async function ReelsAdmin({searchParams}:{searchParams:{ok?:string;err?:string}}){
 const me=await requireAdmin();
 const sb=userClient();
 const [{data,error},{data:settings, error:settingsError}]=await Promise.all([
  sb.from("instagram_reels").select("*").order("sort_order").order("created_at",{ascending:false}),
  sb.from("instagram_sync_settings").select("*").eq("id",1).maybeSingle()
 ]);
 const rows=data??[], tokenReady=!!process.env.INSTAGRAM_ACCESS_TOKEN?.trim(), cronReady=!!process.env.CRON_SECRET?.trim();
 return <AdminShell me={me} msg={{ok:searchParams.ok,err:searchParams.err}}>
 <h1>Instagram Reels</h1>
 <p style={{color:"#5b6b7f"}}>Connect the official Instagram API to import new Reels automatically. Manual Reel links remain supported.</p>
 {error&&<div className="adm-msg err">Reels table unavailable. Run the latest supabase/content-hub.sql.</div>}
 <section className="adm-card" style={{display:"grid",gap:12,marginTop:18}}>
  <h2>Instagram Auto Sync</h2>
  {settingsError&&<div className="adm-msg err">Run the latest Content Hub SQL to enable sync controls.</div>}
  <p><b>Account:</b> {settings?.account_username?"@"+settings.account_username:"Not connected yet"}</p>
  <p><b>API credentials:</b> {tokenReady?"Configured on server":"Not configured"} · <b>Scheduled job:</b> {cronReady?"Secret configured":"Secret missing"}</p>
  <form action={saveInstagramControls} style={{display:"grid",gap:10}}>
   <label><input type="checkbox" name="auto_sync_enabled" defaultChecked={!!settings?.auto_sync_enabled} disabled={!tokenReady}/> Enable automatic Instagram sync</label>
   <label><input type="checkbox" name="website_display_enabled" defaultChecked={settings?.website_display_enabled!==false}/> Show Instagram videos on website</label>
   <button type="submit" disabled={me.role!=="owner"||!!settingsError}>Save Instagram controls</button>
  </form>
  <form action={syncInstagramNow}><button type="submit" disabled={me.role!=="owner"||!tokenReady}>Sync Instagram now</button></form>
  <p style={{color:"#5b6b7f",fontSize:13}}>Last sync: {settings?.last_synced_at?new Date(settings.last_synced_at).toLocaleString("en-IN"):"Never"} · Status: {settings?.last_sync_status||"Not started"}</p>
  {settings?.last_sync_error&&<p className="adm-msg err">{settings.last_sync_error}</p>}
  <p style={{color:"#5b6b7f",fontSize:13}}>Automatic sync runs once daily. The account must be authorized through Meta's official Instagram API with the required media-reading permission.</p>
 </section>
 <form action={saveReel} className="adm-card" style={{display:"grid",gap:10,marginTop:18}}>
 <h2>Add a Reel manually</h2><label>Title<input name="title" required maxLength={100} placeholder="New guppy arrivals"/></label>
 <label>Instagram Reel URL<input name="reel_url" type="url" required placeholder="https://www.instagram.com/reel/..."/></label>
 <label>Caption<input name="caption" maxLength={180} placeholder="Optional short caption"/></label>
 <label>Related product slug<input name="product_slug" placeholder="e.g. red-tuxedo"/></label>
 <label>Display order<input name="sort_order" type="number" defaultValue="0" min="0" max="999999"/></label>
 <label><input type="checkbox" name="published" defaultChecked/> Show on website</label><button type="submit">Save Reel</button>
 </form>
 <h2 style={{marginTop:28}}>Saved Reels ({rows.length})</h2>
 {rows.map((r:any)=><details className="adm-card" key={r.id}><summary><b>{r.caption||r.title||"Instagram Reel"}</b> <span className="adm-pill">{r.published?"Published":"Hidden"} · {r.source==="instagram_api"?"Instagram API":"Manual"}</span></summary>
 <form action={saveReel} style={{display:"grid",gap:10,marginTop:12}}><input type="hidden" name="id" value={r.id}/>
 <label>Reel URL<input name="reel_url" type="url" required defaultValue={r.reel_url}/></label>
 <label>Caption<input name="caption" defaultValue={r.caption??""} maxLength={180}/></label><label>Related product slug<input name="product_slug" defaultValue={r.product_slug??""}/></label>
 <label>Display order<input name="sort_order" type="number" defaultValue={r.sort_order??0}/></label><label><input type="checkbox" name="published" defaultChecked={r.published}/> Show on website</label><button type="submit">Update Reel</button></form>
 {me.role==="owner"&&<form action={deleteReel} style={{marginTop:8}}><input type="hidden" name="id" value={r.id}/><button className="sec">Delete Reel</button></form>}</details>)}
 </AdminShell>;
}

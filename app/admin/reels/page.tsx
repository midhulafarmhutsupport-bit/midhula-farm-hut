import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { saveReel, deleteReel } from "./actions";
export const dynamic="force-dynamic";
export default async function ReelsAdmin({searchParams}:{searchParams:{ok?:string;err?:string}}){
 const me=await requireAdmin(); const {data,error}=await userClient().from("instagram_reels").select("*").order("sort_order").order("created_at",{ascending:false});
 const rows=data??[];
 return <AdminShell me={me} msg={{ok:searchParams.ok,err:searchParams.err}}>
 <h1>Instagram Reels</h1><p style={{color:"#5b6b7f"}}>Paste a public Reel URL. Published videos appear on the homepage; connect each Reel to a fish slug to show a direct WhatsApp enquiry link.</p>
 {error&&<div className="adm-msg err">Run supabase/content-hub.sql in Supabase SQL Editor first.</div>}
 <form action={saveReel} className="adm-card" style={{display:"grid",gap:10,marginTop:18}}>
 <h2>Add a Reel</h2><label>Title<input name="title" required maxLength={100} placeholder="New guppy arrivals"/></label>
 <label>Instagram Reel URL<input name="reel_url" type="url" required placeholder="https://www.instagram.com/reel/..." /></label>
 <label>Caption<input name="caption" maxLength={180} placeholder="Optional short caption"/></label>
 <label>Related product slug<input name="product_slug" placeholder="e.g. red-tuxedo"/></label>
 <label>Display order<input name="sort_order" type="number" defaultValue="0" min="0" max="999999"/></label>
 <label><input type="checkbox" name="published" defaultChecked/> Show on website</label><button type="submit">Save Reel</button>
 </form>
 <h2 style={{marginTop:28}}>Saved Reels ({rows.length})</h2>
 {rows.map((r:any)=><details className="adm-card" key={r.id}><summary><b>{r.caption||r.title||"Instagram Reel"}</b> <span className="adm-pill">{r.published?"Published":"Hidden"}</span></summary>
 <form action={saveReel} style={{display:"grid",gap:10,marginTop:12}}><input type="hidden" name="id" value={r.id}/>
 <label>Title<input name="title" defaultValue={r.title??r.caption??""} maxLength={100}/></label><label>Reel URL<input name="reel_url" type="url" required defaultValue={r.reel_url}/></label>
 <label>Caption<input name="caption" defaultValue={r.caption??""} maxLength={180}/></label><label>Related product slug<input name="product_slug" defaultValue={r.product_slug??""}/></label>
 <label>Display order<input name="sort_order" type="number" defaultValue={r.sort_order??0}/></label><label><input type="checkbox" name="published" defaultChecked={r.published}/> Show on website</label><button type="submit">Update Reel</button></form>
 {me.role==="owner"&&<form action={deleteReel} style={{marginTop:8}}><input type="hidden" name="id" value={r.id}/><button className="sec">Delete Reel</button></form>}</details>)}
 </AdminShell>;
}

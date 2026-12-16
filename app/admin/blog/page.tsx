import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { saveBlog, deleteBlog } from "./actions";
export const dynamic="force-dynamic";
export default async function BlogAdmin({searchParams}:{searchParams:Promise<{ok?:string;err?:string}>}){
 const [{ok,err},me]=await Promise.all([searchParams,requireAdmin()]); const {data,error}=await userClient().from("blog_posts").select("*").order("created_at",{ascending:false});
 const posts=data??[];
 return <AdminShell me={me} msg={{ok,err}}>
 <h1>Blog Manager</h1><p style={{color:"#5b6b7f"}}>Write articles yourself or prepare drafts with AI and review them before publishing. Use blank lines between paragraphs, <code>## </code> for headings and <code>- </code> for lists.</p>
 {error && <div className="adm-msg err">Run supabase/content-hub.sql in Supabase SQL Editor to enable Blogs and Reels.</div>}
 <h2 style={{marginTop:24}}>Create an article</h2>
 <form action={saveBlog} className="adm-card" style={{display:"grid",gap:10}}>
 <label>Article title<input name="title" required maxLength={140} placeholder="e.g. A beginner’s guide to keeping guppies"/></label>
 <label>URL slug<input name="slug" placeholder="leave blank to create automatically"/></label>
 <label>Short summary<textarea name="excerpt" rows={2} maxLength={320}/></label>
 <label>Category<select name="category" defaultValue="Fish Care"><option>Fish Care</option><option>Feeding</option><option>Aquarium Setup</option><option>Species Guide</option><option>Farm Updates</option></select></label>
 <label>Cover image URL (https)<input name="cover_image" type="url" placeholder="https://..."/></label>
 <label>Article text<textarea name="body" rows={14} required maxLength={30000} placeholder={"## Introduction\\nWrite your article...\\n\\n- Tip one\\n- Tip two"}/></label>
 <label>SEO title<input name="seo_title" maxLength={160}/></label><label>SEO description<input name="seo_description" maxLength={320}/></label>
 <label><input type="checkbox" name="published"/> Publish on website now</label><button type="submit">Save article</button>
 </form>
 <h2 style={{marginTop:28}}>Existing articles ({posts.length})</h2>
 {posts.map((p:any)=><details className="adm-card" key={p.id}><summary><b>{p.title}</b> <span className="adm-pill">{p.published?"Published":"Draft"}</span></summary>
 <form action={saveBlog} style={{display:"grid",gap:10,marginTop:12}}><input type="hidden" name="id" value={p.id}/>
 <label>Title<input name="title" defaultValue={p.title} required maxLength={140}/></label><label>Slug<input name="slug" defaultValue={p.slug} required maxLength={100}/></label>
 <label>Summary<textarea name="excerpt" defaultValue={p.excerpt} rows={2}/></label><label>Category<input name="category" defaultValue={p.category}/></label>
 <label>Cover image URL<input name="cover_image" defaultValue={p.cover_image??""}/></label><label>Article text<textarea name="body" defaultValue={p.body} rows={14} required/></label>
 <label>SEO title<input name="seo_title" defaultValue={p.seo_title??""}/></label><label>SEO description<input name="seo_description" defaultValue={p.seo_description??""}/></label>
 <label><input type="checkbox" name="published" defaultChecked={p.published}/> Published</label><button type="submit">Update article</button></form>
 {me.role==="owner"&&<form action={deleteBlog} style={{marginTop:8}}><input type="hidden" name="id" value={p.id}/><button className="sec">Delete article</button></form>}
 </details>)}
 </AdminShell>;
}

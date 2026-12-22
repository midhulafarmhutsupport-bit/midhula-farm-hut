import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { setPostStatus, deletePost, duplicatePost } from "../actions";
import { postDate, type Post } from "@/lib/blog";

export const dynamic = "force-dynamic";
export default async function Blog(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("posts").select("id,slug,title,status,published_at,category,updated_at").order("updated_at", { ascending: false });
  const rows = (data ?? []) as Pick<Post, "id" | "slug" | "title" | "status" | "published_at" | "category" | "updated_at">[];
  return (
    <AdminShell me={me} msg={{ ok: sp.ok, err: sp.err }}>
      <h1>Blog</h1>
      <p style={{ color: "var(--muted)" }}>Published posts appear on the website automatically (Blog section and the /blog page). Drafts stay hidden.</p>
      <p><a className="btn" href="/admin/blog/new">Write a new post</a></p>
      {rows.length === 0 && <p className="adm-card">No posts yet. Write your first one.</p>}
      {rows.map((p) => (
        <div key={p.id} className="adm-card" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ minWidth: 0, flex: "1 1 260px" }}>
            <b>{p.title}</b> <span className="adm-pill">{p.status === "published" ? "Published" : "Draft"}</span>
            <div><small style={{ color: "var(--muted)" }}>{p.category || "No category"} · {p.published_at ? postDate(p.published_at) : "no date"} · /blog/{p.slug}</small></div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a className="btn sec" href={`/admin/blog/${p.id}`}>Edit</a>
            <form action={setPostStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="to" value={p.status === "published" ? "draft" : "publish"} /><button type="submit" className="sec">{p.status === "published" ? "Unpublish" : "Publish"}</button></form>
            <form action={duplicatePost}><input type="hidden" name="id" value={p.id} /><button type="submit" className="sec">Duplicate</button></form>
            <form action={deletePost}><input type="hidden" name="id" value={p.id} /><button type="submit" className="sec" >Delete</button></form>
          </div>
        </div>
      ))}
    </AdminShell>
  );
}

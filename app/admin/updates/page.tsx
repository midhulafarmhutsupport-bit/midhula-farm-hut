import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { setUpdateStatus, deleteUpdate, duplicateUpdate } from "../actions";
import { stateOf, type UpdateRow, type UState } from "@/lib/updateTypes";

export const dynamic = "force-dynamic";
const LABEL: Record<UState, string> = { draft: "Draft", scheduled: "Scheduled", live: "Published", expired: "Expired", unpublished: "Unpublished" };
const when = (d: string | null) => (d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

export default async function Updates(props: { searchParams: Promise<{ q?: string; f?: string; ok?: string; err?: string }> }) {
  const sp = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("updates").select("*").order("updated_at", { ascending: false }).limit(300);
  const all = (data ?? []) as UpdateRow[];
  const q = (sp.q ?? "").toLowerCase().slice(0, 60), f = sp.f ?? "";
  const rows = all.filter((u) => {
    const st = stateOf(u);
    const okF = !f || (f === "post" ? u.kind === "post" : f === "video" ? u.kind === "video" : f === st);
    return okF && (!q || u.title.toLowerCase().includes(q) || (u.product_slug ?? "").includes(q));
  });
  const tabs: [string, string][] = [["", "All"], ["post", "Normal posts"], ["video", "Videos"], ["draft", "Drafts"], ["scheduled", "Scheduled"], ["live", "Published"], ["expired", "Expired"]];
  return (
    <AdminShell me={me} msg={{ ok: sp.ok, err: sp.err }}>
      <h1>Updates</h1>
      <p style={{ color: "var(--muted)" }}>Announcements, new arrivals and videos, like a social media post: add a poster, write a few lines, choose where it shows, then publish. Live offers are in Offers and reels in Reels. Posts here are never sent to Instagram or YouTube automatically.</p>
      <p><a className="btn" href="/admin/updates/new">New post</a></p>
      <form className="adm-filters" method="get">
        {f && <input type="hidden" name="f" value={f} />}
        <input name="q" placeholder="Search by title or product" defaultValue={sp.q ?? ""} /><button className="sec" type="submit">Search</button>
        {tabs.map(([k, l]) => <a key={k} className={"btn " + (k === f ? "" : "sec")} href={"?" + new URLSearchParams({ ...(k ? { f: k } : {}), ...(sp.q ? { q: sp.q } : {}) }).toString()}>{l}</a>)}
      </form>
      {rows.length === 0 && <p className="adm-card">Nothing here yet.</p>}
      {rows.map((u) => {
        const st = stateOf(u);
        return (
          <div key={u.id} className="adm-card" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ minWidth: 0, flex: "1 1 260px" }}>
              <b>{u.title}</b> <span className={"adm-pill" + (st === "live" ? "" : " adm-off")}>{LABEL[st]}</span> <span className="adm-pill">{u.kind === "video" ? "Video" : "Post"}</span>{u.featured && <span className="adm-pill">Featured</span>}
              <div><small className="adm-muted">{u.placements.join(", ")} · {u.publish_at ? "from " + when(u.publish_at) : "no start"}{u.expires_at ? " · until " + when(u.expires_at) : ""} · /updates/{u.slug}</small></div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a className="btn sec" href={`/admin/updates/${u.id}`}>Edit</a>
              <form action={setUpdateStatus}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="to" value={st === "live" || st === "scheduled" ? "unpublished" : "published"} /><button type="submit" className="sec">{st === "live" || st === "scheduled" ? "Unpublish" : "Publish"}</button></form>
              <form action={duplicateUpdate}><input type="hidden" name="id" value={u.id} /><button type="submit" className="sec">Duplicate</button></form>
              <form action={deleteUpdate}><input type="hidden" name="id" value={u.id} /><button type="submit" className="danger">Delete</button></form>
            </div>
          </div>
        );
      })}
    </AdminShell>
  );
}

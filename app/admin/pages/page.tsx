import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import { allPages } from "@/lib/pages";
import { savePage, addPage, deletePage } from "../actions";

export const dynamic = "force-dynamic";

export default async function Pages(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const pages = await allPages();
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Pages</h1>
      <p style={{ color: "var(--muted)" }}>These are the pages linked at the bottom of the website: About us, Privacy policy, Refund and return policy and Terms. Change the text any time. A blank line starts a new paragraph, a line starting with <code>## </code> is a heading, and lines starting with <code>- </code> make a list. Please read every page and change anything that is not how you really work.</p>
      {pages.map((p) => (
        <details key={p.slug} className="adm-card">
          <summary><b>{p.title}</b> <span className="adm-pill">{p.published ? "On the website" : "Hidden"}</span> {!p.custom && !p.edited && <small>(original text)</small>} <small>/p/{p.slug}</small></summary>
          <form action={savePage} style={{ marginTop: 12, display: "grid", gap: 10 }}>
            <input type="hidden" name="slug" value={p.slug} />
            <label>Title<input name="title" defaultValue={p.title} maxLength={100} required /></label>
            <label>Text<textarea name="body" defaultValue={p.body} rows={16} maxLength={20000} required style={{ fontFamily: "inherit" }} /></label>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
              <label><input type="checkbox" name="published" defaultChecked={p.published} /> Show on website</label>
              <label><input type="checkbox" name="in_footer" defaultChecked={p.in_footer} /> Link in footer</label>
              <label>Order <input type="number" name="sort_order" defaultValue={p.sort_order} min={0} max={1000} style={{ width: 80 }} /></label>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit">Save page</button>
              <a className="btn sec" href={`/p/${p.slug}`} target="_blank" rel="noreferrer">View on website</a>
            </div>
          </form>
          {me.role === "owner" && (p.edited || p.custom) && (
            <form action={deletePage} style={{ marginTop: 8 }}><input type="hidden" name="slug" value={p.slug} /><button type="submit" className="sec">{p.custom ? "Delete this page" : "Go back to the original text"}</button></form>
          )}
        </details>
      ))}
      <h2 style={{ marginTop: 28 }}>Add a new page</h2>
      <form action={addPage} className="adm-card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input name="title" placeholder="Page title, for example Shipping and delivery" maxLength={100} required style={{ flex: "1 1 260px" }} />
        <button type="submit">Add page</button>
      </form>
    </AdminShell>
  );
}

import { requireAdmin } from "@/lib/admin/auth";
import { serviceClient } from "@/lib/supabase/service";
import AdminShell from "@/components/AdminShell";
import { deleteOldActivity } from "../actions";

const AREA: Record<string, string> = { products: "Product", settings: "Website settings", leads: "Lead", categories: "Product type", product_photos: "Product photo", site_pages: "Page", reels: "Reel", site_blocks: "Home text", reviews: "Review", offers: "Offer", audit: "Activity log" };
const OP: Record<string, string> = { insert: "added", update: "changed", delete: "deleted", cleanup: "cleaned" };
const SKIP = new Set(["updated_at", "updated_by", "created_at", "created_by", "sort_order"]);
type Entry = { id: number; at: string; user_id: string | null; action: string; detail: Record<string, unknown> | null };
const when = (s: string) => new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const short = (v: unknown) => { const t = typeof v === "string" ? v : JSON.stringify(v); return t == null ? "empty" : t.length > 70 ? t.slice(0, 70) + "..." : t === "" ? "empty" : t; };
const keyOf = (d: Record<string, unknown> | null) => String(d?.slug ?? d?.key ?? d?.id ?? "");
const nameOf = (d: Record<string, unknown> | null) => String(d?.name ?? d?.title ?? d?.slug ?? d?.key ?? d?.path ?? d?.id ?? "").slice(0, 80);

export default async function Activity(props: { searchParams: Promise<{ ok?: string; err?: string; who?: string; area?: string; days?: string }> }) {
  const sp = await props.searchParams;
  const me = await requireAdmin({ owner: true });
  const svc = serviceClient();
  const days = [1, 7, 30, 90, 365].includes(Number(sp.days)) ? Number(sp.days) : 30;
  let rows: Entry[] = [], total = 0, oldest: string | null = null;
  const emails = new Map<string, string>();
  if (svc) {
    let q = svc.from("audit_log").select("id,at,user_id,action,detail").gte("at", new Date(Date.now() - days * 864e5).toISOString()).order("at", { ascending: false }).limit(500);
    if (sp.who && /^[0-9a-f-]{36}$/.test(sp.who)) q = q.eq("user_id", sp.who);
    if (sp.area && AREA[sp.area]) q = q.like("action", sp.area + ".%");
    const [{ data }, { data: u }, c, o] = await Promise.all([q, svc.auth.admin.listUsers({ perPage: 200 }), svc.from("audit_log").select("id", { count: "exact", head: true }), svc.from("audit_log").select("at").order("at").limit(1)]);
    rows = (data ?? []) as Entry[]; total = c.count ?? 0; oldest = (o.data?.[0] as { at: string } | undefined)?.at ?? null;
    for (const x of u?.users ?? []) emails.set(x.id, x.email ?? "");
  }
  // For a change, show what it was before: the previous entry for the same item in this list.
  const prev = new Map<string, Record<string, unknown>>(), diffs = new Map<number, string[]>();
  for (const r of [...rows].reverse()) {
    const [tbl, op] = r.action.split("."), k = tbl + "|" + keyOf(r.detail);
    if (op === "update" && r.detail && prev.has(k)) {
      const old = prev.get(k)!, ch: string[] = [];
      for (const f of Object.keys(r.detail)) if (!SKIP.has(f) && JSON.stringify(old[f]) !== JSON.stringify(r.detail[f])) ch.push(`${f.replace(/_/g, " ")}: ${short(old[f])} → ${short(r.detail[f])}`);
      diffs.set(r.id, ch);
    }
    if (r.detail) prev.set(k, r.detail);
  }
  const people = [...new Set([...emails.entries()].map(([id, e]) => id + "|" + e))].map((s) => s.split("|"));
  const qs = (o: Record<string, string>) => new URLSearchParams({ ...(sp.who ? { who: sp.who } : {}), ...(sp.area ? { area: sp.area } : {}), days: String(days), ...o }).toString();
  return (
    <AdminShell me={me} msg={{ ok: sp.ok, err: sp.err }}>
      <h1>Activity</h1>
      <p className="adm-muted">Who changed what, and when. Every change in the admin panel is recorded here automatically. Only the owner can see this page.</p>
      {!svc && <div className="adm-msg err">The server key is missing on Vercel (SUPABASE_SERVICE_ROLE_KEY), so the activity cannot be shown yet.</div>}
      <form className="adm-filters" method="get">
        <select name="who" defaultValue={sp.who ?? ""} aria-label="Person"><option value="">Everyone</option>{people.map(([id, e]) => <option key={id} value={id}>{e}</option>)}</select>
        <select name="area" defaultValue={sp.area ?? ""} aria-label="What was changed"><option value="">All changes</option>{Object.entries(AREA).filter(([k]) => k !== "audit").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="days" defaultValue={String(days)} aria-label="Period"><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option></select>
        <button type="submit">Show</button>
      </form>
      <p className="adm-muted">{rows.length === 500 ? "Showing the latest 500. Narrow the person or period to see more. " : `${rows.length} entr${rows.length === 1 ? "y" : "ies"}. `}Times are India time.</p>
      <div className="adm-scroll">
        <table className="adm-tbl">
          <thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const [tbl, op] = r.action.split("."), nm = nameOf(r.detail), ch = diffs.get(r.id);
              return (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{when(r.at)}</td>
                  <td>{r.user_id ? emails.get(r.user_id) || "(removed person)" : "System"}</td>
                  <td><b>{AREA[tbl] ?? tbl}</b> {OP[op] ?? op}{nm && <><br /><small>{nm}</small></>}</td>
                  <td>{ch?.length ? <details><summary>{ch.length} field{ch.length === 1 ? "" : "s"} changed</summary><ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{ch.slice(0, 12).map((c) => <li key={c}><small>{c}</small></li>)}</ul></details> : <small className="adm-muted">{op === "update" ? "No earlier record to compare" : ""}</small>}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={4} className="adm-muted">Nothing in this period.</td></tr>}
          </tbody>
        </table>
      </div>
      <form action={deleteOldActivity} className="adm-card" style={{ marginTop: 16 }}>
        <b>Clear old activity</b> <span className="adm-muted">(owner only)</span>
        <p className="adm-muted" style={{ margin: "6px 0" }}>{total} entries are stored{oldest ? `, the oldest from ${when(oldest)}` : ""}. Delete the entries older than:</p>
        <select name="days" defaultValue="90" aria-label="Delete entries older than"><option value="30">30 days</option><option value="60">60 days</option><option value="90">90 days</option><option value="180">180 days</option><option value="365">1 year</option></select>{" "}
        <button className="danger" type="submit">Delete old entries</button>
        <p className="adm-muted" style={{ margin: "6px 0 0" }}>This cannot be undone. The clean-up itself is written to the log.</p>
      </form>
    </AdminShell>
  );
}

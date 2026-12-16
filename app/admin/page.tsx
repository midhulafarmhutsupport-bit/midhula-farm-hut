import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { diagnose } from "@/lib/admin/diagnose";

export default async function Dashboard(props: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const sb = userClient();
  const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
  const cnt = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [today, week, month, fresh, out, few, recent] = await Promise.all([
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).gte("created_at", day(1))),
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).gte("created_at", day(7))),
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).gte("created_at", day(30))),
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).eq("status", "new")),
    cnt(sb.from("products").select("slug", { count: "exact", head: true }).eq("availability", "out_of_stock")),
    cnt(sb.from("products").select("slug", { count: "exact", head: true }).eq("availability", "few_left")),
    sb.from("leads").select("product_name,source").gte("created_at", day(30)).not("product_name", "is", null).limit(1000),
  ]);
  // Can the public website read your edits? It needs the server key (SUPABASE_SERVICE_ROLE_KEY) on Vercel.
  const conn = await diagnose();
  const siteOk = conn.ok;
  const tally = new Map<string, number>();
  for (const r of recent.data ?? []) tally.set(r.product_name!, (tally.get(r.product_name!) ?? 0) + 1);
  const top = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.e === "owner" ? "Only the owner can open this page." : undefined }}>
      <h1>Dashboard</h1>
      {siteOk ? (
        <div className="adm-msg ok" role="status">Website connection: working. Your edits and WhatsApp taps are being used and saved.</div>
      ) : (
        <div className="adm-msg err" role="alert">
          Website connection: <b>not working</b>. The public site is still showing the built-in prices and not your edits, and button taps are not recorded.
          <ul style={{ margin: "8px 0 0", paddingLeft: 20, fontWeight: 500 }}>{conn.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          <div style={{ marginTop: 8, fontWeight: 500 }}>Fix it in Vercel → Settings → Environment Variables (<code>SUPABASE_SERVICE_ROLE_KEY</code>), then Redeploy.</div>
        </div>
      )}
      <div className="adm-grid">
        <div className="adm-stat"><b>{today}</b><span>WhatsApp taps, 24 h</span></div>
        <div className="adm-stat"><b>{week}</b><span>last 7 days</span></div>
        <div className="adm-stat"><b>{month}</b><span>last 30 days</span></div>
        <div className="adm-stat"><b>{fresh}</b><span>new, not followed up</span></div>
        <div className="adm-stat"><b>{out}</b><span>sold out products</span></div>
        <div className="adm-stat"><b>{few}</b><span>few left</span></div>
      </div>
      <div className="adm-card">
        <h2 style={{ marginTop: 0 }}>Most asked-about fish (30 days)</h2>
        {top.length ? <ol>{top.map(([n, c]) => <li key={n}>{n} <span className="adm-pill">{c}</span></li>)}</ol> : <p>No taps yet. They appear here when visitors press Order on WhatsApp.</p>}
        <p style={{ color: "#5b6b7f", fontSize: 13 }}>A &ldquo;tap&rdquo; means a visitor pressed the button. It does not mean they sent the message or bought. Orders and payments are handled in WhatsApp.</p>
      </div>
    </AdminShell>
  );
}

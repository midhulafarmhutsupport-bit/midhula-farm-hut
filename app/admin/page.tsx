import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { diagnose } from "@/lib/admin/diagnose";
import { PRODUCTS } from "@/lib/data";

export default async function Dashboard(props: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const sb = userClient();
  const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
  const cnt = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [today, week, month, fresh, out, few, recent, custom, soon, pending, offersOn, posts] = await Promise.all([
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).gte("created_at", day(1))),
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).gte("created_at", day(7))),
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).gte("created_at", day(30))),
    cnt(sb.from("leads").select("id", { count: "exact", head: true }).eq("status", "new")),
    cnt(sb.from("products").select("slug", { count: "exact", head: true }).eq("availability", "out_of_stock")),
    cnt(sb.from("products").select("slug", { count: "exact", head: true }).eq("availability", "few_left")),
    sb.from("leads").select("product_name,source").gte("created_at", day(30)).not("product_name", "is", null).limit(1000),
    cnt(sb.from("products").select("slug", { count: "exact", head: true }).eq("is_custom", true)),
    cnt(sb.from("products").select("slug", { count: "exact", head: true }).eq("availability", "coming_soon")),
    cnt(sb.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending")),
    cnt(sb.from("offers").select("id", { count: "exact", head: true }).eq("active", true)),
    cnt(sb.from("posts").select("id", { count: "exact", head: true }).eq("status", "published")),
  ]);
  const total = PRODUCTS.length + custom, available = Math.max(0, total - out - soon);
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
      <p className="adm-muted" style={{ margin: "0 0 18px" }}>A quick look at the shop. Every number below comes from your live data.</p>
      <h2 style={{ marginTop: 4 }}>Catalogue</h2>
      <div className="adm-grid">
        <a className="adm-stat" href="/admin/products"><span>Total products</span><b>{total}</b><em>Manage products</em></a>
        <a className="adm-stat s-ok" href="/admin/products"><span>Available</span><b>{available}</b><em>In stock or few left</em></a>
        <a className="adm-stat s-err" href="/admin/products"><span>Out of stock</span><b>{out}</b><em>Marked sold out</em></a>
        <a className="adm-stat s-warn" href="/admin/products"><span>Few left</span><b>{few}</b><em>Running low</em></a>
      </div>
      <h2>Needs your attention</h2>
      <div className="adm-grid">
        <a className="adm-stat s-acc" href="/admin/leads"><span>New leads</span><b>{fresh}</b><em>Not followed up yet</em></a>
        <a className="adm-stat s-acc" href="/admin/reviews"><span>Pending reviews</span><b>{pending}</b><em>Waiting for approval</em></a>
      </div>
      <h2>Live on the website</h2>
      <div className="adm-grid">
        <a className="adm-stat" href="/admin/offers"><span>Active offers</span><b>{offersOn}</b><em>Switched on</em></a>
        <a className="adm-stat" href="/admin/blog"><span>Published blogs</span><b>{posts}</b><em>Manage blog</em></a>
      </div>
      <h2>WhatsApp taps</h2>
      <div className="adm-grid">
        <div className="adm-stat"><span>Last 24 hours</span><b>{today}</b></div>
        <div className="adm-stat"><span>Last 7 days</span><b>{week}</b></div>
        <div className="adm-stat"><span>Last 30 days</span><b>{month}</b></div>
      </div>
      <div className="adm-card">
        <h2 style={{ marginTop: 0 }}>Most asked-about fish (30 days)</h2>
        {top.length ? <ol>{top.map(([n, c]) => <li key={n}>{n} <span className="adm-pill">{c}</span></li>)}</ol> : <p>No taps yet. They appear here when visitors press Order on WhatsApp.</p>}
        <p className="adm-muted">A &ldquo;tap&rdquo; means a visitor pressed the button. It does not mean they sent the message or bought. Orders and payments are handled in WhatsApp.</p>
      </div>
    </AdminShell>
  );
}

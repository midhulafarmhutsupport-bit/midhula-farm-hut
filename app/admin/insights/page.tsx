import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { getContent } from "@/lib/content";

export const dynamic = "force-dynamic";
type Fish = { slug: string; views: number; visitors: number; likes: number; seconds: number; avg_seconds: number };
type Data = { visitors: number; views: number; likes: number; avg_seconds: number; orders: number; fish: Fish[]; orders_by_fish: Record<string, number>; missed: { term: string; n: number }[]; daily: { day: string; visitors: number }[] };
const dur = (s: number) => (s >= 3600 ? Math.floor(s / 3600) + "h " + Math.round((s % 3600) / 60) + "m" : s >= 60 ? Math.floor(s / 60) + "m " + Math.round(s % 60) + "s" : Math.round(s) + "s");

export default async function Insights(props: { searchParams: Promise<{ days?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const days = [7, 30, 90].includes(Number(searchParams.days)) ? Number(searchParams.days) : 30;
  const [{ data, error }, content] = await Promise.all([userClient().rpc("admin_insights", { p_days: days }), getContent()]);
  const d = data as Data | null;
  const names = new Map(content.products.map((p) => [p.slug ?? "", p.name]));
  const nm = (slug: string) => names.get(slug) ?? slug.replace(/-/g, " ");
  const fish = d?.fish ?? [];
  const top = (title: string, hint: string, list: Fish[], val: (f: Fish) => string) => (
    <div className="adm-card">
      <h3 style={{ margin: "0 0 4px" }}>{title}</h3><small style={{ color: "var(--muted)" }}>{hint}</small>
      <ol style={{ margin: "10px 0 0", paddingLeft: 22, display: "grid", gap: 4 }}>{list.slice(0, 8).map((f) => <li key={f.slug}><b>{nm(f.slug)}</b> <span style={{ color: "var(--muted)" }}>{val(f)}</span></li>)}{!list.length && <li style={{ listStyle: "none", marginLeft: -22 }}>Nothing yet.</li>}</ol>
    </div>
  );
  const maxDay = Math.max(1, ...(d?.daily ?? []).map((x) => x.visitors));
  return (
    <AdminShell me={me}>
      <h1>Insights</h1>
      <div className="adm-filters">{[7, 30, 90].map((n) => <a key={n} className={"btn " + (n === days ? "" : "sec")} href={"?days=" + n}>Last {n} days</a>)}</div>
      {error && <p className="adm-err">Insights are not ready yet: {error.message}</p>}
      <p style={{ color: "var(--muted)" }}>Counted without names, phone numbers or IP addresses. A &ldquo;visitor&rdquo; is one phone or computer on one day, so the same person on two days counts twice. Numbers start from the day this feature went live.</p>
      <div className="adm-grid">
        <div className="adm-stat"><b>{d?.visitors ?? 0}</b><span>Visitors</span></div>
        <div className="adm-stat"><b>{d?.views ?? 0}</b><span>Fish opened</span></div>
        <div className="adm-stat"><b>{d?.likes ?? 0}</b><span>Likes</span></div>
        <div className="adm-stat"><b>{dur(d?.avg_seconds ?? 0)}</b><span>Average time on one fish</span></div>
        <div className="adm-stat"><b>{d?.orders ?? 0}</b><span>Order button taps</span></div>
      </div>
      <div className="adm-cols" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16 }}>
        {top("Most viewed", "How many times a fish was opened", [...fish].sort((a, b) => b.views - a.views), (f) => f.views + " views by " + f.visitors + " visitors")}
        {top("Most time spent", "Total time people looked at it", [...fish].sort((a, b) => b.seconds - a.seconds).filter((f) => f.seconds > 0), (f) => dur(f.seconds) + " (" + dur(f.avg_seconds) + " each time)")}
        {top("Most liked", "Hearts tapped", [...fish].sort((a, b) => b.likes - a.likes).filter((f) => f.likes > 0), (f) => f.likes + " likes")}
        {top("Most orders", "Order button taps", Object.entries(d?.orders_by_fish ?? {}).sort((a, b) => b[1] - a[1]).map(([slug, n]) => ({ slug, views: 0, visitors: 0, likes: 0, seconds: 0, avg_seconds: 0, n }) as Fish & { n: number }), (f) => (f as Fish & { n: number }).n + " taps")}
      </div>
      <div className="adm-card">
        <h3 style={{ margin: "0 0 4px" }}>Searched but not found</h3><small style={{ color: "var(--muted)" }}>Customers looked for these and we do not list them. Good ideas for new fish.</small>
        <p style={{ margin: "10px 0 0" }}>{(d?.missed ?? []).length ? (d!.missed).map((m) => <span key={m.term} className="adm-pill" style={{ marginRight: 6, display: "inline-block", marginBottom: 6 }}>{m.term} &times;{m.n}</span>) : "Nothing yet."}</p>
      </div>
      <div className="adm-card">
        <h3 style={{ margin: "0 0 10px" }}>Visitors each day</h3>
        {(d?.daily ?? []).slice(-31).map((x) => <div key={x.day} style={{ display: "grid", gridTemplateColumns: "86px 1fr 40px", gap: 8, alignItems: "center", fontSize: 13 }}><span>{new Date(x.day).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span><span style={{ height: 10, borderRadius: 6, background: "currentColor", opacity: .55, width: Math.max(2, (x.visitors / maxDay) * 100) + "%" }} /><b>{x.visitors}</b></div>)}
        {!d?.daily?.length && <p>No visits counted yet.</p>}
      </div>
    </AdminShell>
  );
}

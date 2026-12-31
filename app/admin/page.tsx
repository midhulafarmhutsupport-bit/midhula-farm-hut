import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { diagnose } from "@/lib/admin/diagnose";
import { PRODUCTS } from "@/lib/data";
import { productHealth } from "@/lib/admin/health";

export default async function Dashboard(props: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const sb = userClient();
  const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
  const cnt = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [today, week, month, fresh, out, few, recent, custom, soon, pending, offersOn, posts, upd, reelsOn, trend, lastLead] = await Promise.all([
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
    cnt(sb.from("updates").select("id", { count: "exact", head: true }).eq("status", "published")),
    cnt(sb.from("reels").select("id", { count: "exact", head: true }).eq("published", true)),
    sb.from("leads").select("created_at").gte("created_at", day(14)).limit(5000),
    sb.from("leads").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const [{ data: hRows }, { data: hPh }] = await Promise.all([sb.from("products").select("slug,is_custom,deleted,published,cutout_path,image_path"), sb.from("product_photos").select("slug")]);
  const hl = productHealth((hRows ?? []) as Parameters<typeof productHealth>[0], new Set((hPh ?? []).map((x: { slug: string }) => x.slug)));
  const total = PRODUCTS.length + custom, available = Math.max(0, total - out - soon);
  const conn = await diagnose();
  const tally = new Map<string, number>();
  for (const r of recent.data ?? []) tally.set(r.product_name!, (tally.get(r.product_name!) ?? 0) + 1);
  const top = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8), topMax = top[0]?.[1] ?? 1;
  // taps per day for the last 14 days (India time), from the same leads table as the counts above
  const ist = (t: number) => new Date(t + 5.5 * 36e5).toISOString().slice(0, 10);
  const perDay = new Map<string, number>();
  for (const r of (trend.data ?? []) as { created_at: string }[]) { const k = ist(Date.parse(r.created_at)); perDay.set(k, (perDay.get(k) ?? 0) + 1); }
  const days = Array.from({ length: 14 }, (_, i) => { const t = Date.now() - (13 - i) * 864e5, k = ist(t); return { k, n: perDay.get(k) ?? 0 }; });
  const dMax = Math.max(1, ...days.map((d) => d.n)), anyTap = days.some((d) => d.n > 0);
  const now = new Date(Date.now() + 5.5 * 36e5), dateLabel = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const lastTap = lastLead.data?.created_at ? new Date(lastLead.data.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : null;
  const quick: [string, string][] = [["/admin/products", "Add product"], ["/admin/reels", "Reels"], ["/admin/offers", "Offers"], ["/admin/reviews", "Reviews"], ["/admin/blog", "Blog"], ["/admin/hero", "Hero banner"]];
  const stat = (label: string, n: number, href: string, note: string, tone = "") => <a className={"dsh-stat " + tone} href={href}><span>{label}</span><b>{n}</b><em>{note}</em></a>;
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.e === "owner" ? "Only the owner can open this page." : undefined }}>
      <div className="dsh">
        <header className="dsh-head">
          <div><h1>Dashboard</h1><p>Store overview &middot; {dateLabel}</p></div>
          <a className="btn sec" href="/" target="_blank" rel="noreferrer">View site</a>
        </header>
        {!conn.ok && (
          <div className="adm-msg err" role="alert">
            Website connection is not working. The public site shows built-in prices, and button taps are not recorded.
            <ul style={{ margin: "8px 0 0", paddingLeft: 20, fontWeight: 500 }}>{conn.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            <div style={{ marginTop: 8, fontWeight: 500 }}>Fix it in Vercel &rarr; Settings &rarr; Environment Variables (<code>SUPABASE_SERVICE_ROLE_KEY</code>), then redeploy.</div>
          </div>
        )}

        <section className="dsh-sec" aria-labelledby="d-cat"><h2 id="d-cat">Catalogue</h2>
          <div className="dsh-grid">
            {stat("Total products", total, "/admin/products", "All fish, plants and more")}
            {stat("Available", available, "/admin/products", "Excludes sold out and coming soon", "ok")}
            {stat("Out of stock", out, "/admin/products", "Marked sold out", out ? "err" : "")}
            {stat("Few left", few, "/admin/products", "Running low", few ? "warn" : "")}
          </div>
        </section>

        <div className="dsh-two">
          <section className="dsh-sec" aria-labelledby="d-att"><h2 id="d-att">Needs attention</h2>
            <div className="dsh-grid c2">
              {stat("New enquiries", fresh, "/admin/leads", fresh ? "Not followed up" : "All followed up", fresh ? "acc" : "")}
              {stat("No swimming picture", hl.cutout.length, "/admin/products?need=cutout", hl.cutout.length ? "Shown as a flat photo, no cut-out" : "All products have one", hl.cutout.length ? "warn" : "")}
              {stat("No photo at all", hl.photo.length, "/admin/products?need=photo", hl.photo.length ? "Shown as a letter placeholder" : "All products have a photo", hl.photo.length ? "err" : "")}
              {stat("Pending reviews", pending, "/admin/reviews", pending ? "Waiting for approval" : "Nothing waiting", pending ? "acc" : "")}
            </div>
          </section>
          <section className="dsh-sec" aria-labelledby="d-web"><h2 id="d-web">Website content</h2>
            <div className="dsh-grid c2">
              {stat("Active offers", offersOn, "/admin/offers", "Switched on")}
              {stat("Published blogs", posts, "/admin/blog", "Blog posts")}
              {stat("Published updates", upd, "/admin/updates", "Updates")}
              {stat("Published reels", reelsOn, "/admin/reels", "With a video")}
            </div>
          </section>
        </div>

        <section className="dsh-sec" aria-labelledby="d-wa"><h2 id="d-wa">WhatsApp button taps</h2>
          <div className="dsh-card">
            <div className="dsh-nums">
              <div><span>Last 24 hours</span><b>{today}</b></div><div><span>Last 7 days</span><b>{week}</b></div><div><span>Last 30 days</span><b>{month}</b></div>
            </div>
            {anyTap ? (
              <figure className="dsh-chart" aria-label="WhatsApp button taps per day, last 14 days">
                <div className="dsh-bars">{days.map((d) => <div key={d.k} className="dsh-col" title={`${d.k}: ${d.n}`}><i style={{ height: `${Math.max(d.n ? 6 : 0, (d.n / dMax) * 100)}%` }} /><small>{d.k.slice(8)}</small></div>)}</div>
                <figcaption>Taps per day, last 14 days{lastTap ? ` · latest tap ${lastTap}` : ""}</figcaption>
              </figure>
            ) : <p className="dsh-empty">No taps in the last 14 days.</p>}
            <p className="dsh-note">A tap means a visitor pressed a WhatsApp button. It is not a confirmed order; orders and payments are handled in WhatsApp.</p>
          </div>
        </section>

        <div className="dsh-two">
          <section className="dsh-sec" aria-labelledby="d-top"><h2 id="d-top">Most asked-about products <small>30 days</small></h2>
            <div className="dsh-card">
              {top.length ? <ol className="dsh-top">{top.map(([n, c]) => (
                <li key={n}><a href={`/admin/products?q=${encodeURIComponent(n)}`}>{n}</a><span className="dsh-meter"><i style={{ width: `${(c / topMax) * 100}%` }} /></span><b>{c} {c === 1 ? "tap" : "taps"}</b></li>
              ))}</ol> : <p className="dsh-empty">No product taps yet.</p>}
            </div>
          </section>
          <section className="dsh-sec" aria-labelledby="d-q"><h2 id="d-q">Quick actions</h2>
            <div className="dsh-quick">{quick.map(([h, l]) => <a key={h} className="btn sec" href={h}>{l}</a>)}</div>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}

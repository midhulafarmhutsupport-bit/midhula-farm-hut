import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { saveLead } from "../actions";

type Lead = { id: string; created_at: string; product_name: string | null; source: string; device: string | null; status: string; note: string | null; follow_up: string | null; contact_name: string | null; contact_phone: string | null; variant: string | null; category: string | null; page: string | null; enquiries: number | null; last_enquiry_at: string | null };
const when = (s: string) => new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Leads(props: { searchParams: Promise<{ q?: string; from?: string; to?: string; status?: string; ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const status = ["new", "contacted", "won", "lost", "followup"].includes(searchParams.status ?? "") ? searchParams.status! : "";
  let q = userClient().from("leads").select("id,created_at,variant,category,page,enquiries,last_enquiry_at,product_name,source,device,status,note,follow_up,contact_name,contact_phone").order("created_at", { ascending: false }).limit(200);
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const day = (v?: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? "") ? v! : "");
  const term = (searchParams.q ?? "").replace(/[^\p{L}\p{N} +.-]/gu, "").trim().slice(0, 40), from = day(searchParams.from), to = day(searchParams.to);
  if (status === "followup") q = q.lte("follow_up", today).in("status", ["new", "contacted"]); else if (status) q = q.eq("status", status);
  if (from) q = q.gte("created_at", from + "T00:00:00+05:30");
  if (to) q = q.lte("created_at", to + "T23:59:59+05:30");
  if (term) q = q.or(`product_name.ilike.%${term}%,variant.ilike.%${term}%,contact_name.ilike.%${term}%,contact_phone.ilike.%${term}%,note.ilike.%${term}%`);
  const { data } = await q;
  const ret = new URLSearchParams({ ...(status ? { status } : {}), ...(term ? { q: term } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();
  const keep = (st: string) => "?" + new URLSearchParams({ ...(st ? { status: st } : {}), ...(term ? { q: term } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();
  const rows = (data as Lead[] | null ?? []);
  const due = rows.filter((l) => l.follow_up && l.follow_up <= today && (l.status === "new" || l.status === "contacted")).length;
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Enquiries</h1>
      <p style={{ color: "var(--muted)" }}>A lead is created when a visitor taps an Order or WhatsApp button, before WhatsApp opens. We cannot tell whether the message was actually sent, and WhatsApp chats are private, so these are enquiries, not confirmed orders. Customer name and number are blank until you add them. The same visitor tapping the same item within 30 minutes is counted once ("tapped ×N").</p>
      {due > 0 && <p className="adm-card" style={{ borderColor: "var(--adm-accent)" }}><b>{due} follow-up{due === 1 ? "" : "s"} due</b> today or earlier. <a href={keep("followup")}>Show them</a></p>}
      <form className="adm-filters" method="get">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" placeholder="Search product, option, name, phone, notes" defaultValue={term} />
        <input type="date" name="from" defaultValue={from} aria-label="From date" /><input type="date" name="to" defaultValue={to} aria-label="To date" />
        <button className="sec" type="submit">Search</button>
      </form>
      <div className="adm-filters">
        {[["", "All"], ["new", "New"], ["contacted", "Contacted"], ["won", "Won"], ["lost", "Lost"], ["followup", "Follow-up required"]].map(([s, label]) => <a key={s} className={"btn " + (s === status ? "" : "sec")} href={keep(s)}>{label}</a>)}
        <a className="btn sec" href="/admin/export/leads">Export CSV</a>
      </div>
      {rows.map((l) => (
        <form key={l.id} action={saveLead} className="adm-card">
          <input type="hidden" name="id" value={l.id} /><input type="hidden" name="ret" value={ret} />
          <b>{l.product_name ?? "General enquiry"}{l.variant ? " – " + l.variant : ""}</b> <span className="adm-pill">{l.source}</span>{l.category && <span className="adm-pill">{l.category}</span>}{(l.enquiries ?? 1) > 1 && <span className="adm-pill">tapped ×{l.enquiries}</span>}{l.follow_up && l.follow_up <= today && (l.status === "new" || l.status === "contacted") && <span className="adm-pill adm-off">follow up due</span>} <small>{when(l.created_at)} · {l.device}{l.page ? " · " + l.page : ""}{!l.contact_name && !l.contact_phone ? " · anonymous" : ""}</small>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            <select name="status" defaultValue={l.status} aria-label="Status"><option value="new">New</option><option value="contacted">Contacted</option><option value="won">Won (sold)</option><option value="lost">Lost</option></select>
            <input name="contact_name" placeholder="Customer name" defaultValue={l.contact_name ?? ""} maxLength={80} />
            <input name="contact_phone" placeholder="Phone" defaultValue={l.contact_phone ?? ""} maxLength={20} />
            <input type="date" name="follow_up" defaultValue={l.follow_up ?? ""} aria-label="Follow up date" />
          </div>
          <textarea name="note" placeholder="Notes" defaultValue={l.note ?? ""} maxLength={1000} style={{ marginTop: 8 }} />
          <button type="submit">Save</button>
        </form>
      ))}
      {!rows.length && <p>No leads here yet.</p>}
    </AdminShell>
  );
}

import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { saveLead } from "../actions";

type Lead = { id: string; created_at: string; product_name: string | null; source: string; device: string | null; status: string; note: string | null; follow_up: string | null; contact_name: string | null; contact_phone: string | null };
const when = (s: string) => new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Leads(props: { searchParams: Promise<{ status?: string; ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const status = ["new", "contacted", "won", "lost"].includes(searchParams.status ?? "") ? searchParams.status! : "";
  let q = userClient().from("leads").select("id,created_at,product_name,source,device,status,note,follow_up,contact_name,contact_phone").order("created_at", { ascending: false }).limit(200);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  const ret = status ? "status=" + status : "";
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Leads</h1>
      <p style={{ color: "var(--muted)" }}>Each row is a tap on an Order or WhatsApp button. WhatsApp chats are private, so we cannot see the messages. After you chat with the customer, set the status and add their name or number here.</p>
      <div className="adm-filters">
        {["", "new", "contacted", "won", "lost"].map((s) => <a key={s} className={"btn " + (s === status ? "" : "sec")} href={s ? "?status=" + s : "?"}>{s || "All"}</a>)}
        <a className="btn sec" href="/admin/export/leads">Export CSV</a>
      </div>
      {(data as Lead[] | null ?? []).map((l) => (
        <form key={l.id} action={saveLead} className="adm-card">
          <input type="hidden" name="id" value={l.id} /><input type="hidden" name="ret" value={ret} />
          <b>{l.product_name ?? "General enquiry"}</b> <span className="adm-pill">{l.source}</span> <small>{when(l.created_at)} · {l.device}</small>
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
      {!data?.length && <p>No leads here yet.</p>}
    </AdminShell>
  );
}

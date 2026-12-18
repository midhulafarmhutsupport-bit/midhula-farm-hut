import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { setReviewStatus, deleteReview, addReview } from "../actions";

type R = { source?: string | null; id: string; created_at: string; name: string; place: string | null; rating: number; body: string; status: string };
const when = (s: string) => new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export default async function Reviews(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("reviews").select("id,created_at,name,place,rating,body,status,source").order("created_at", { ascending: false }).limit(200);
  const rows = (data as R[] | null) ?? [];
  const groups: [string, string, R[]][] = [
    ["pending", "Waiting for your approval", rows.filter((r) => r.status === "pending")],
    ["approved", "On the website", rows.filter((r) => r.status === "approved")],
    ["hidden", "Hidden", rows.filter((r) => r.status === "hidden")],
  ];
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Reviews</h1>
      <p style={{ color: "#5b6b7f" }}>Visitors can no longer write reviews on the website. Reviews already here can be shown or hidden. Nothing appears until you approve it. You can approve or hide a review, but you cannot change what the customer wrote, so every review on the site is a real customer&apos;s own words. Please approve only reviews from people who really bought from or visited Midhula Farm Hut.</p>
      <h2 style={{ marginTop: 20 }}>Add a customer's review</h2>
      <form action={addReview} className="adm-card" style={{ display: "grid", gap: 10 }}>
        <p style={{ margin: 0, color: "#5b6b7f" }}>Use this only for a review a real customer sent you (for example on WhatsApp or Instagram) and who agreed to show it on your website. Copy their words exactly. Never write or change a review yourself. Every review shows where it was shared.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label style={{ flex: "1 1 200px" }}>Customer name<input name="name" required minLength={2} maxLength={40} /></label>
          <label style={{ flex: "1 1 200px" }}>Town (optional)<input name="place" maxLength={40} /></label>
          <label>Stars<select name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label>Shared on<select name="source" defaultValue="whatsapp"><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option><option value="google">Google</option><option value="in person">In person</option></select></label>
          <label>Date<input type="date" name="reviewed_on" /></label>
        </div>
        <label>What the customer wrote<textarea name="body" required minLength={10} maxLength={600} rows={4} /></label>
        <label><input type="checkbox" name="consent" /> This is a real customer's review in their own words, and they allowed me to show it on the website.</label>
        <div><button type="submit">Add review to website</button></div>
      </form>
      {groups.map(([key, title, list]) => (
        <section key={key}>
          <h2 style={{ marginTop: 24 }}>{title} ({list.length})</h2>
          {!list.length && <p style={{ color: "#5b6b7f" }}>{key === "pending" ? "No new reviews waiting." : "None."}</p>}
          {list.map((r) => (
            <div key={r.id} className="adm-card">
              <b>{r.name}</b>{r.place ? ", " + r.place : ""} <span className="adm-pill" aria-label={r.rating + " stars"}>{stars(r.rating)}</span> <small>{when(r.created_at)}</small>
              <p style={{ margin: "8px 0", whiteSpace: "pre-wrap" }}>{r.body}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {r.status !== "approved" && <form action={setReviewStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="approved" /><button type="submit">Approve and show</button></form>}
                {r.status !== "hidden" && <form action={setReviewStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="hidden" /><button type="submit" className="sec">Hide</button></form>}
                {me.role === "owner" && <form action={deleteReview}><input type="hidden" name="id" value={r.id} /><button type="submit" className="sec">Delete</button></form>}
              </div>
            </div>
          ))}
        </section>
      ))}
    </AdminShell>
  );
}

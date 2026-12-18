import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { setReviewStatus, deleteReview } from "../actions";

type R = { id: string; created_at: string; name: string; place: string | null; rating: number; body: string; status: string };
const when = (s: string) => new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export default async function Reviews(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const { data } = await userClient().from("reviews").select("id,created_at,name,place,rating,body,status").order("created_at", { ascending: false }).limit(200);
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

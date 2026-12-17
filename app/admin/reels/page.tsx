import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import { allReels } from "@/lib/reels";
import { getContent } from "@/lib/content";
import { slugify } from "@/lib/data";
import { addReel, saveReel, deleteReel } from "../actions";

export const dynamic = "force-dynamic";

export default async function Reels(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const [reels, { products }] = await Promise.all([allReels(), getContent()]);
  const fish = products.filter((p) => p.cat !== "Food").map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name })).sort((a, b) => a.name.localeCompare(b.name));
  const Pick = ({ sel }: { sel: string[] }) => (
    <label>Fish in this video <small style={{ color: "#5b6b7f" }}>(hold Ctrl or press and hold to pick several. Customers get an Order button for each)</small>
      <select name="fish" multiple size={8} defaultValue={sel} style={{ width: "100%" }}>
        {fish.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
      </select>
    </label>
  );
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Reels</h1>
      <p style={{ color: "#5b6b7f" }}>Add your latest Instagram reels here. They show on the website under “Latest reels”, newest first, and the fish you tag get an Order button under the video. In Instagram open the reel, tap the three dots, choose Copy link, and paste it below.</p>
      <h2>Add a reel</h2>
      <form action={addReel} className="adm-card" style={{ display: "grid", gap: 10 }}>
        <label>Instagram link<input name="url" placeholder="https://www.instagram.com/reel/…" required maxLength={300} /></label>
        <label>Title (optional)<input name="title" placeholder="For example New batch of koi guppies" maxLength={120} /></label>
        <Pick sel={[]} />
        <div><button type="submit">Add reel</button></div>
      </form>
      <h2 style={{ marginTop: 28 }}>Your reels ({reels.length})</h2>
      {reels.length === 0 && <p style={{ color: "#5b6b7f" }}>No reels yet.</p>}
      {reels.map((r) => (
        <details key={r.id} className="adm-card">
          <summary><b>{r.title || "Reel " + r.code}</b> <span className="adm-pill">{r.published ? "On the website" : "Hidden"}</span> {r.pinned && <span className="adm-pill">Pinned first</span>} <small>{r.slugs.length} fish tagged</small></summary>
          <form action={saveReel} style={{ marginTop: 12, display: "grid", gap: 10 }}>
            <input type="hidden" name="id" value={r.id} />
            <label>Title<input name="title" defaultValue={r.title} maxLength={120} /></label>
            <Pick sel={r.slugs} />
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <label><input type="checkbox" name="published" defaultChecked={r.published} /> Show on website</label>
              <label><input type="checkbox" name="pinned" defaultChecked={r.pinned} /> Pin to the front</label>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit">Save</button>
              <a className="btn sec" href={`https://www.instagram.com/${r.kind}/${r.code}/`} target="_blank" rel="noreferrer">Open on Instagram</a>
            </div>
          </form>
          <form action={deleteReel} style={{ marginTop: 8 }}><input type="hidden" name="id" value={r.id} /><button type="submit" className="sec">Remove from website</button></form>
        </details>
      ))}
    </AdminShell>
  );
}

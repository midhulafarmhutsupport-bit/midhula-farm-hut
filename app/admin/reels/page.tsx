import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import { allReels } from "@/lib/reels";
import { getContent } from "@/lib/content";
import { slugify } from "@/lib/data";
import { addReel, saveReel, deleteReel, saveInstagram, syncNow } from "../actions";
import { igConfigured } from "@/lib/instagram";
import ReelVideoUploader from "@/components/ReelVideoUploader";
import { removeReelVideo } from "../actions";
import { userClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Reels(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const [reels, { products }] = await Promise.all([allReels(), getContent()]);
  const { data: st } = await userClient().from("settings").select("ig_sync,ig_auto_publish,ig_max,ig_last_sync,ig_last_status,show_reels").eq("id", 1).maybeSingle();
  const conn = igConfigured();
  const when = st?.ig_last_sync ? new Date(st.ig_last_sync).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "never";
  const fish = products.filter((p) => p.cat !== "Food").map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name })).sort((a, b) => a.name.localeCompare(b.name));
  const Pick = ({ sel, names = [] }: { sel: string[]; names?: string[] }) => (
    <label>Fish in this video <small style={{ color: "var(--muted)" }}>(hold Ctrl or press and hold to pick several. Customers get an Order button for each)</small>
      <select name="fish" multiple size={8} defaultValue={sel} style={{ width: "100%" }}>
        {fish.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
      </select>
      <span style={{ display: "block", marginTop: 10 }}>Other fish names to order <small style={{ color: "var(--muted)" }}>(optional, separate with commas. For a fish that is not in your list. Each gets its own Order button)</small></span>
      <input name="names" defaultValue={names.join(", ")} maxLength={300} placeholder="For example Blue discus, Red parrot" style={{ width: "100%" }} />
    </label>
  );
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Reels</h1>
      <p style={{ color: "var(--muted)" }}>Add your latest Instagram reels here. For each reel, upload its video file so it plays right on your website (without sending visitors to Instagram). A reel shows on the website only after its video file is uploaded. They show on the website under “Latest reels”, newest first, and the fish you tag get an Order button under the video. In Instagram open the reel, tap the three dots, choose Copy link, and paste it below.</p>
      <h2>Automatic from Instagram</h2>
      <div className="adm-card" style={{ display: "grid", gap: 10 }}>
        <p style={{ margin: 0 }}>Connection: <span className="adm-pill">{conn ? "Keys found" : "Not connected yet"}</span> &nbsp; Last check: <b>{when}</b></p>
        {st?.ig_last_status && <p style={{ margin: 0, color: "var(--muted)" }}>{st.ig_last_status}</p>}
        <form action={saveInstagram} style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
            <label><input type="checkbox" name="ig_sync" defaultChecked={!!st?.ig_sync} /> Automatically add my new Instagram reels</label>
            <label><input type="checkbox" name="ig_auto_publish" defaultChecked={st?.ig_auto_publish ?? true} /> Show them on the website straight away</label>
            <label><input type="checkbox" name="show_reels" defaultChecked={st?.show_reels ?? true} /> Show the Latest reels section</label>
            <label>How many reels to show <input type="number" name="ig_max" min={1} max={12} defaultValue={st?.ig_max ?? 8} style={{ width: 70 }} /></label>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="submit">Save</button></div>
        </form>
        <form action={syncNow}><button type="submit" className="sec" disabled={!conn}>Check Instagram now</button></form>
        <details>
          <summary><b>One-time setup (about 20 minutes)</b></summary>
          <ol style={{ lineHeight: 1.6 }}>
            <li>Your Instagram must be a <b>Professional</b> account (Business or Creator) and connected to a Facebook Page. In Instagram: Settings, Account type and tools, switch to Professional.</li>
            <li>Open developers.facebook.com, create an app of type Business, and add the product <b>Instagram</b> (Instagram API with Facebook Login). Give it the permissions <b>instagram_basic</b>, <b>pages_show_list</b> and <b>pages_read_engagement</b>.</li>
            <li>In the Graph API Explorer, generate a user token for your Page, then turn it into a long-lived token and then a <b>Page access token</b>. A Page token made from a long-lived token does not expire. Also note your <b>Instagram Business account ID</b>.</li>
            <li>In Vercel, open the project, Settings, Environment Variables, and add <b>IG_USER_ID</b> (the account ID) and <b>IG_ACCESS_TOKEN</b> (the Page token). Add <b>CRON_SECRET</b> with any long random text. Then Redeploy. Never paste these keys into chat or into the website code.</li>
            <li>Come back here, switch on automatic adding and press <b>Check Instagram now</b>. New reels are added by themselves about every 20 minutes when someone visits the site, and once a day for sure.</li>
          </ol>
          <p style={{ color: "var(--muted)" }}>Fish names written in the caption of a reel are tagged for you automatically. You can change the tags on any reel below. Until you set this up, you can still paste links by hand.</p>
        </details>
      </div>

      <h2 style={{ marginTop: 24 }}>Add a reel by hand</h2>
      <form action={addReel} className="adm-card" style={{ display: "grid", gap: 10 }}>
        <label>Instagram link<input name="url" placeholder="https://www.instagram.com/reel/…" required maxLength={300} /></label>
        <label>Title (optional)<input name="title" placeholder="For example New batch of koi guppies" maxLength={120} /></label>
        <Pick sel={[]} />
        <div><button type="submit">Add reel</button></div>
      </form>
      <h2 style={{ marginTop: 28 }}>Your reels ({reels.length})</h2>
      {reels.length === 0 && <p style={{ color: "var(--muted)" }}>No reels yet.</p>}
      {reels.map((r) => (
        <details key={r.id} className="adm-card">
          <summary><b>{r.title || "Reel " + r.code}</b> <span className="adm-pill">{!r.video ? "Hidden: upload its video" : r.published ? "On the website" : "Hidden"}</span> {r.pinned && <span className="adm-pill">Pinned first</span>} <small>{r.slugs.length} fish tagged{r.source === "instagram" ? " · from Instagram" : ""}</small></summary>
          <form action={saveReel} style={{ marginTop: 12, display: "grid", gap: 10 }}>
            <input type="hidden" name="id" value={r.id} />
            <label>Title<input name="title" defaultValue={r.title} maxLength={120} /></label>
            <Pick sel={r.slugs} names={r.names} />
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <label><input type="checkbox" name="published" defaultChecked={r.published} /> Show on website</label>
              <label><input type="checkbox" name="pinned" defaultChecked={r.pinned} /> Pin to the front</label>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit">Save</button>
              <a className="btn sec" href={`https://www.instagram.com/${r.kind}/${r.code}/`} target="_blank" rel="noreferrer">Open on Instagram</a>
            </div>
          </form>
          <div style={{ marginTop: 12 }}>
            <b>Video file</b> <span className="adm-pill">{r.video ? "Plays on the website" : "No file yet"}</span>
            <ReelVideoUploader id={r.id} has={!!r.video} />
            {r.video && <form action={removeReelVideo}><input type="hidden" name="id" value={r.id} /><button type="submit" className="sec">Remove video file</button></form>}
          </div>
          <form action={deleteReel} style={{ marginTop: 8 }}><input type="hidden" name="id" value={r.id} /><button type="submit" className="sec">Remove from website</button></form>
        </details>
      ))}
    </AdminShell>
  );
}

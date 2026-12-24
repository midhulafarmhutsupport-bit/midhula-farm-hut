import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import { allReels } from "@/lib/reels";
import { getContent } from "@/lib/content";
import { slugify } from "@/lib/data";
import { kindOf } from "@/lib/kind";
import { offerImageUrl } from "@/lib/offerTypes";
import { addReel, deleteReel, saveInstagram, syncNow } from "../actions";
import { igConfigured } from "@/lib/instagram";
import ReelUpload from "@/components/ReelUpload";
import ReelEditor, { type Cat } from "@/components/ReelEditor";
import { reelVideoUrl } from "@/lib/supabase/env";
import { userClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const PRESETS = [10, 20, 50, 100];
export default async function Reels(props: { searchParams: Promise<{ ok?: string; err?: string; q?: string; f?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const [reels, { products }] = await Promise.all([allReels(), getContent()]);
  const { data: st } = await userClient().from("settings").select("ig_sync,ig_auto_publish,ig_max,ig_last_sync,ig_last_status,show_reels,reels_order").eq("id", 1).maybeSingle();
  const conn = igConfigured();
  const when = st?.ig_last_sync ? new Date(st.ig_last_sync).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "never";
  const catalogue: Cat[] = products.filter((p) => kindOf(p.cat) === "fish" || kindOf(p.cat) === "plant").map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name, kind: kindOf(p.cat) === "plant" ? "plant" as const : "fish" as const })).sort((a, b) => a.name.localeCompare(b.name));
  const q = (searchParams.q ?? "").trim().toLowerCase().slice(0, 60), f = searchParams.f ?? "all";
  const shown = reels.filter((r) => {
    if (q && !(r.title.toLowerCase().includes(q) || r.tags.some((t) => t.name.toLowerCase().includes(q)))) return false;
    switch (f) { case "instagram": return r.source === "instagram"; case "upload": return r.source === "upload"; case "published": return r.published && !!r.video; case "draft": return !r.published; case "hidden": return r.published && !r.video; default: return true; }
  });
  const n = { all: reels.length, instagram: reels.filter((r) => r.source === "instagram").length, upload: reels.filter((r) => r.source === "upload").length, published: reels.filter((r) => r.published && r.video).length, draft: reels.filter((r) => !r.published).length };
  const max = st?.ig_max ?? 8, preset = PRESETS.includes(max);
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Reels</h1>
      <div className="dsh-grid" style={{ margin: "10px 0 6px" }}>
        <div className="dsh-stat"><span>All reels</span><b>{n.all}</b></div>
        <div className="dsh-stat"><span>Published</span><b>{n.published}</b></div>
        <div className="dsh-stat"><span>Drafts</span><b>{n.draft}</b></div>
        <div className="dsh-stat"><span>Uploaded videos</span><b>{n.upload}</b></div>
      </div>

      <h2>Add a video</h2>
      <ReelUpload />

      <h2>Website display</h2>
      <form action={saveInstagram} className="adm-card" style={{ display: "grid", gap: 12 }}>
        <input type="hidden" name="ig_sync" value={st?.ig_sync ? "on" : ""} />{(st?.ig_auto_publish ?? true) && <input type="hidden" name="ig_auto_publish" value="on" />}
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
          <label className="inl"><input type="checkbox" name="show_reels" defaultChecked={st?.show_reels ?? true} /> Show the Latest reels section</label>
          <label>Order<select name="reels_order" defaultValue={st?.reels_order ?? "latest"}><option value="latest">Latest first (pinned on top)</option><option value="manual">My own order (arrows below)</option></select></label>
          <label>How many to show on the website
            <span style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {PRESETS.map((p) => <button type="button" key={p} className={p === max ? "" : "sec"} data-preset={p} style={{ minWidth: 48 }}>{p}</button>)}
              <input type="number" name="ig_max" min={1} max={500} defaultValue={max} style={{ width: 84 }} aria-label="Custom number of reels" />
            </span>
          </label>
        </div>
        <small className="adm-muted">This is only how many appear on the website. You can store as many reels as you like here{preset ? "" : ` (now showing ${max})`}.</small>
        <div><button type="submit">Save display settings</button></div>
        <script dangerouslySetInnerHTML={{ __html: 'document.querySelectorAll("[data-preset]").forEach(function(b){b.addEventListener("click",function(){var i=b.closest("form").querySelector("input[name=ig_max]");i.value=b.getAttribute("data-preset");})})' }} />
      </form>

      <h2>Automatic from Instagram</h2>
      <div className="adm-card" style={{ display: "grid", gap: 10 }}>
        <p style={{ margin: 0 }}>Connection: <span className="adm-pill">{conn ? "Keys found" : "Not connected yet"}</span> &nbsp; Last check: <b>{when}</b></p>
        {st?.ig_last_status && <p style={{ margin: 0, color: "var(--muted)" }}>{st.ig_last_status}</p>}
        <form action={saveInstagram} style={{ display: "grid", gap: 10 }}>
          <input type="hidden" name="ig_max" value={max} /><input type="hidden" name="reels_order" value={st?.reels_order ?? "latest"} />
          {st?.show_reels !== false && <input type="hidden" name="show_reels" value="on" />}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
            <label className="inl"><input type="checkbox" name="ig_sync" defaultChecked={!!st?.ig_sync} /> Add my new Instagram reels automatically</label>
            <label className="inl"><input type="checkbox" name="ig_auto_publish" defaultChecked={st?.ig_auto_publish ?? true} /> Publish them straight away</label>
          </div>
          <div><button type="submit">Save</button></div>
        </form>
        <form action={syncNow}><button type="submit" className="sec" disabled={!conn}>Sync Instagram now</button></form>
        <details>
          <summary><b>One-time setup</b></summary>
          <ol style={{ lineHeight: 1.6 }}>
            <li>Your Instagram must be a <b>Professional</b> account (Business or Creator) connected to a Facebook Page.</li>
            <li>At developers.facebook.com create a Business app, add <b>Instagram</b> (API with Facebook Login) with the permissions <b>instagram_basic</b>, <b>pages_show_list</b> and <b>pages_read_engagement</b>.</li>
            <li>Make a long-lived <b>Page access token</b> and note your <b>Instagram Business account ID</b>.</li>
            <li>In Vercel → Settings → Environment Variables add <b>IG_USER_ID</b>, <b>IG_ACCESS_TOKEN</b> and <b>CRON_SECRET</b> (any long random text), then redeploy. Never paste these keys into chat or into the website code.</li>
            <li>Come back here, switch on automatic adding and press <b>Sync Instagram now</b>. If the token expires, the status line above says so; make a new token and replace it in Vercel.</li>
          </ol>
          <p style={{ color: "var(--muted)" }}>Imported reels need their video file uploaded below before they show on the website. Until this is connected you can still add reels by pasting a link or uploading a video.</p>
        </details>
      </div>

      <h2>Add by Instagram link</h2>
      <form action={addReel} className="adm-card" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <label style={{ flex: "2 1 260px" }}>Instagram link<input name="url" placeholder="https://www.instagram.com/reel/…" required maxLength={300} /></label>
        <label style={{ flex: "1 1 180px" }}>Title (optional)<input name="title" maxLength={120} /></label>
        <button type="submit">Add reel</button>
      </form>

      <h2>All reels ({shown.length}{shown.length !== reels.length ? ` of ${reels.length}` : ""})</h2>
      <form method="get" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <input name="q" defaultValue={searchParams.q ?? ""} placeholder="Search by title or product" aria-label="Search reels" style={{ flex: "1 1 220px" }} />
        <select name="f" defaultValue={f} aria-label="Filter">
          <option value="all">All ({n.all})</option><option value="published">Published ({n.published})</option><option value="draft">Drafts ({n.draft})</option>
          <option value="upload">Uploaded ({n.upload})</option><option value="instagram">Instagram ({n.instagram})</option><option value="hidden">Published, no video</option>
        </select>
        <button type="submit" className="sec">Filter</button>
      </form>
      {reels.length === 0 && <p style={{ color: "var(--muted)" }}>No reels yet. Upload a video above to start.</p>}
      {reels.length > 0 && shown.length === 0 && <p style={{ color: "var(--muted)" }}>No reel matches.</p>}
      {shown.map((r) => {
        const i = reels.findIndex((x) => x.id === r.id);
        return <ReelEditor key={r.id + r.tags.length} catalogue={catalogue} r={{ id: r.id, title: r.title, description: r.description, published: r.published, pinned: r.pinned, tags: r.tags, waOn: r.waOn, waText: r.waText, thumbUrl: offerImageUrl(r.thumb) ?? null, thumbPath: r.thumb ?? "", video: reelVideoUrl(r.video) ?? null, source: r.source, code: r.code, kind: r.kind, first: i === 0, last: i === reels.length - 1 }} />;
      })}
    </AdminShell>
  );
}

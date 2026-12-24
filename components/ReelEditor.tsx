"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveReelFull, moveReel, deleteReelFull, removeReelVideo } from "@/app/admin/actions";
import { UNITS, tagDefault, fmtQty, type ReelTag } from "@/lib/reelTags";
import { frameThumb, uploadThumb } from "./ReelUpload";
import ReelVideoUploader from "./ReelVideoUploader";

export type Cat = { slug: string; name: string; kind: "fish" | "plant" };
export type EditReel = { id: string; title: string; description: string; published: boolean; pinned: boolean; tags: ReelTag[]; waOn: boolean; waText: string; thumbUrl: string | null; thumbPath: string; video: string | null; source: string; code: string; kind: string; first: boolean; last: boolean };

function TagRow({ t, set, remove }: { t: ReelTag; set: (p: Partial<ReelTag>) => void; remove: () => void }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(t.qtys.join(", "));
  const upd = (v: string) => { setQ(v); set({ qtys: v.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0) }); };
  return (
    <div className="rt-row">
      <div className="rt-top">
        <label className="inl" title="Customers can order this product from the reel"><input type="checkbox" checked={t.on} onChange={(e) => set({ on: e.target.checked })} /> <b>{t.name}</b></label>
        <span className="adm-pill">{t.kind === "plant" ? "Plant" : "Fish"}</span>
        <small className="adm-muted">{t.qtys.length ? t.qtys.map((n) => fmtQty(t, n)).join(" · ") : "no quick choices"}{t.custom ? " · custom" : ""}{t.per > 1 ? ` · ${t.per} per ${t.unit.toLowerCase()}` : ""}</small>
        <span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <button type="button" className="sec sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Done" : "Quantity settings"}</button>
          <button type="button" className="sec sm" onClick={remove} aria-label={`Remove ${t.name} tag`}>Remove tag</button>
        </span>
      </div>
      {open && (
        <div className="rt-set">
          <label>Unit<input list="rt-units" value={t.unit} maxLength={12} onChange={(e) => set({ unit: e.target.value })} /></label>
          <label>Quick choices<input value={q} onChange={(e) => upd(e.target.value)} placeholder="1, 3, 6, 12" /></label>
          <label>Items in one unit<input type="number" min={0} max={500} value={t.per} onChange={(e) => set({ per: Number(e.target.value) })} aria-describedby="rt-per" /></label>
          <label>Minimum<input type="number" min={1} value={t.min} onChange={(e) => set({ min: Number(e.target.value) })} /></label>
          <label>Maximum<input type="number" min={1} value={t.max} onChange={(e) => set({ max: Number(e.target.value) })} /></label>
          <label>Step<input type="number" min={1} value={t.step} onChange={(e) => set({ step: Number(e.target.value) })} /></label>
          <label>Price (optional)<input value={t.price} maxLength={30} onChange={(e) => set({ price: e.target.value })} placeholder="For example 40" /></label>
          <label>Availability note (optional)<input value={t.stock} maxLength={60} onChange={(e) => set({ stock: e.target.value })} placeholder="Leave empty to say nothing" /></label>
          <label className="inl"><input type="checkbox" checked={t.custom} onChange={(e) => set({ custom: e.target.checked })} /> Customer can type their own number</label>
          <small id="rt-per" className="adm-muted" style={{ gridColumn: "1 / -1" }}>For a pack of 6 fish: unit Pack, items in one unit 6. The WhatsApp message then shows the pack size and the total. Leave 0 for single pieces. Only fill price or availability if it is true today.</small>
        </div>
      )}
    </div>
  );
}

/** One reel: details, tagged products with their own quantity settings, WhatsApp text, thumbnail, order, delete. */
export default function ReelEditor({ r, catalogue }: { r: EditReel; catalogue: Cat[] }) {
  const router = useRouter();
  const [s, setS] = useState({ title: r.title, description: r.description, published: r.published, pinned: r.pinned, waOn: r.waOn, waText: r.waText, thumb: r.thumbPath });
  const [tags, setTags] = useState<ReelTag[]>(r.tags), [q, setQ] = useState(""), [custom, setCustom] = useState(""), [ckind, setCkind] = useState<"fish" | "plant">("fish");
  const [thumbUrl, setThumbUrl] = useState(r.thumbUrl), [msg, setMsg] = useState(""), [pending, start] = useTransition(), [confirm, setConfirm] = useState(false), [dirty, setDirty] = useState(false);
  const mark = () => { setDirty(true); setMsg(""); };
  const hits = useMemo(() => { const n = q.trim().toLowerCase(); return n.length < 2 ? [] : catalogue.filter((c) => c.name.toLowerCase().includes(n) && !tags.some((t) => t.slug === c.slug)).slice(0, 8); }, [q, catalogue, tags]);
  const add = (t: ReelTag) => { if (tags.length >= 20) { setMsg("Up to 20 products per reel."); return; } setTags([...tags, t]); setQ(""); setCustom(""); mark(); };
  const save = (extra: Partial<typeof s> = {}) => start(async () => {
    const next = { ...s, ...extra };
    const res = await saveReelFull(JSON.stringify({ id: r.id, ...next, tags }));
    if (res.ok) { setS(next); setDirty(false); setMsg(next.published && !r.video ? "Saved, but it will not show until a video is uploaded." : "Saved. It is on the website within a minute."); router.refresh(); } else setMsg(res.error ?? "Could not save");
  });
  async function thumbFromFile(f?: File) {
    if (!f) return;
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 720 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const b: Blob | null = await new Promise((res) => c.toBlob(res, "image/webp", 0.82)); if (!b) throw new Error("x");
      const p = await uploadThumb(b); setS((x) => ({ ...x, thumb: p })); setThumbUrl(URL.createObjectURL(b)); mark();
    } catch { setMsg("Could not use that picture."); }
  }
  async function thumbFromVideo() {
    const v = document.getElementById("rv-" + r.id) as HTMLVideoElement | null; if (!v) return;
    try { const b = await frameThumb(v); if (!b) throw new Error("x"); const p = await uploadThumb(b); setS((x) => ({ ...x, thumb: p })); setThumbUrl(URL.createObjectURL(b)); mark(); } catch { setMsg("Could not take a frame. Pause the video first."); }
  }
  const status = !r.video ? "No video" : s.published ? "Published" : "Draft";
  return (
    <details className="adm-card rt-card">
      <summary>
        <b>{s.title || (r.source === "instagram" ? "Reel " + r.code : "Untitled video")}</b>{" "}
        <span className="adm-pill">{status}</span> <span className="adm-pill">{r.source === "instagram" ? "Instagram" : r.source === "upload" ? "Upload" : "Link"}</span>
        {s.pinned && <span className="adm-pill">Pinned</span>} <small>{tags.length} tagged</small>
      </summary>
      <div className="rt-body">
        <div className="rt-media">
          {r.video ? <video id={"rv-" + r.id} src={r.video} poster={thumbUrl ?? undefined} controls muted playsInline preload="metadata" crossOrigin="anonymous" /> : <div className="rt-novid">No video yet</div>}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            {r.video && <button type="button" className="sec sm" onClick={thumbFromVideo}>Use current frame as thumbnail</button>}
            <label className="btn sec sm" style={{ cursor: "pointer" }}>Upload thumbnail<input type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => thumbFromFile(e.target.files?.[0])} /></label>
            {s.thumb && <button type="button" className="sec sm" onClick={() => { setS({ ...s, thumb: "" }); setThumbUrl(null); mark(); }}>Remove thumbnail</button>}
          </div>
          <div style={{ marginTop: 10 }}>
            <ReelVideoUploader id={r.id} has={!!r.video} />
            {r.video && <form action={removeReelVideo}><input type="hidden" name="id" value={r.id} /><button type="submit" className="sec sm">Delete video file</button></form>}
          </div>
        </div>
        <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
          <label>Title<input value={s.title} maxLength={120} onChange={(e) => { setS({ ...s, title: e.target.value }); mark(); }} /></label>
          <label>Description (optional)<textarea value={s.description} maxLength={400} rows={2} onChange={(e) => { setS({ ...s, description: e.target.value }); mark(); }} style={{ height: "auto", padding: 8 }} /></label>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <label className="inl"><input type="checkbox" checked={s.published} onChange={(e) => { setS({ ...s, published: e.target.checked }); mark(); }} /> Published on the website</label>
            <label className="inl"><input type="checkbox" checked={s.pinned} onChange={(e) => { setS({ ...s, pinned: e.target.checked }); mark(); }} /> Pin to the front</label>
          </div>

          <div>
            <b>Fish and plants in this video</b>
            <p className="adm-muted" style={{ margin: "2px 0 8px" }}>Customers pick these, choose a quantity and send one WhatsApp enquiry. Removing a tag never changes the catalogue.</p>
            {tags.map((t, i) => <TagRow key={i + t.name} t={t} set={(p) => { setTags(tags.map((x, j) => (j === i ? { ...x, ...p } : x))); mark(); }} remove={() => { setTags(tags.filter((_, j) => j !== i)); mark(); }} />)}
            {!tags.length && <p className="adm-muted">Nothing tagged yet.</p>}
            <datalist id="rt-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
            <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the catalogue by name" aria-label="Search the catalogue" />
              {hits.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{hits.map((c) => <button type="button" key={c.slug} className="sec sm" onClick={() => add(tagDefault(c.kind, c.name, c.slug))}>+ {c.name}</button>)}</div>}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <input value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={60} placeholder="Not in the catalogue? Type a name" aria-label="Custom product name" style={{ flex: "1 1 200px" }} />
                <select value={ckind} onChange={(e) => setCkind(e.target.value as "fish" | "plant")} aria-label="Type"><option value="fish">Fish</option><option value="plant">Plant</option></select>
                <button type="button" className="sec" disabled={custom.trim().length < 2} onClick={() => add(tagDefault(ckind, custom.trim()))}>Add name</button>
              </div>
            </div>
          </div>

          <div>
            <label className="inl"><input type="checkbox" checked={s.waOn} onChange={(e) => { setS({ ...s, waOn: e.target.checked }); mark(); }} /> WhatsApp ordering on for this reel</label>
            {s.waOn && <label style={{ display: "block", marginTop: 6 }}>Opening message (optional)<textarea rows={2} maxLength={300} value={s.waText} placeholder="Empty uses the standard message. {reel} is replaced by the title." onChange={(e) => { setS({ ...s, waText: e.target.value }); mark(); }} style={{ height: "auto", padding: 8, width: "100%" }} /></label>}
          </div>

          <div className="rt-bar">
            <button type="button" disabled={pending || !dirty} onClick={() => save()}>{pending ? "Saving…" : "Save"}</button>
            <button type="button" className="sec" disabled={pending} onClick={() => save({ published: !s.published })}>{s.published ? "Unpublish" : "Publish now"}</button>
            <span style={{ display: "inline-flex", gap: 4 }}>
              <button type="button" className="sec sm" disabled={r.first || pending} aria-label="Move up" onClick={() => start(async () => { await moveReel(r.id, -1); router.refresh(); })}>↑</button>
              <button type="button" className="sec sm" disabled={r.last || pending} aria-label="Move down" onClick={() => start(async () => { await moveReel(r.id, 1); router.refresh(); })}>↓</button>
            </span>
            {r.source === "instagram" || r.source === "manual" ? <a className="btn sec sm" href={`https://www.instagram.com/${r.kind}/${r.code}/`} target="_blank" rel="noreferrer">Open on Instagram</a> : null}
            <span style={{ marginLeft: "auto" }}>
              {confirm ? <>Delete this reel and its video? <button type="button" className="danger sm" disabled={pending} onClick={() => start(async () => { const x = await deleteReelFull(r.id); if (x.ok) router.refresh(); else setMsg(x.error ?? "Could not delete"); })}>Yes, delete</button> <button type="button" className="sec sm" onClick={() => setConfirm(false)}>Keep</button></> : <button type="button" className="danger sm" onClick={() => setConfirm(true)}>Delete reel</button>}
            </span>
            {dirty && <span className="tk-dirty" role="status">● Unsaved changes</span>}
            <small role="status" className="adm-muted">{msg}</small>
          </div>
        </div>
      </div>
    </details>
  );
}

"use client";
import { useState } from "react";
import { saveUpdate } from "@/app/admin/actions";
import { PLACEMENTS, type UpdateRow } from "@/lib/updateTypes";
import UpdateMedia from "./UpdateMedia";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const local = (d: string | null) => (d ? new Date(new Date(d).getTime() + 5.5 * 3600e3).toISOString().slice(0, 16) : "");
/** Create or edit a post: poster and details, where it shows, when it runs, and a live preview. */
export default function UpdateForm({ u, products }: { u?: UpdateRow; products: { slug: string; name: string }[] }) {
  const [title, setTitle] = useState(u?.title ?? ""), [excerpt, setExcerpt] = useState(u?.excerpt ?? ""), [kind, setKind] = useState(u?.kind ?? "post");
  const [media, setMedia] = useState({ images: u?.images ?? [], video: u?.video_path ?? "" }), [link, setLink] = useState(u?.link_kind ?? "whatsapp");
  const main = media.images[0];
  return (
    <form action={saveUpdate} className="adm-card" style={{ display: "grid", gap: 12 }}>
      {u && <input type="hidden" name="id" value={u.id} />}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label>Type<select name="kind" value={kind} onChange={(e) => setKind(e.target.value as "post" | "video")}><option value="post">Normal post</option><option value="video">Video post</option></select></label>
        <label style={{ flex: "1 1 260px" }}>Title<input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={120} placeholder="New guppy batch arrived" /></label>
      </div>
      <label>Short description (shown on the card)<textarea name="excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} maxLength={300} /></label>
      <label>Full description<textarea name="body" defaultValue={u?.body} rows={8} maxLength={20000} /></label>
      <UpdateMedia images={media.images} video={media.video} onChange={setMedia} />
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 220px" }}>Related product (optional)<select name="product_slug" defaultValue={u?.product_slug ?? ""}><option value="">None</option>{products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>
        <label>Click action<select name="link_kind" value={link} onChange={(e) => setLink(e.target.value as "none" | "whatsapp" | "url")}><option value="whatsapp">Enquire on WhatsApp</option><option value="url">Open a link</option><option value="none">Nothing</option></select></label>
        {link === "url" && <label style={{ flex: "1 1 240px" }}>Link (https://…)<input name="link_url" defaultValue={u?.link_url ?? ""} maxLength={300} /></label>}
        {link !== "none" && <label>Button text<input name="link_label" defaultValue={u?.link_label} maxLength={30} placeholder={link === "url" ? "Learn more" : "Ask on WhatsApp"} /></label>}
      </div>
      <fieldset style={{ border: "1px solid var(--line)", borderRadius: 10 }}>
        <legend><b>Where it appears</b></legend>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {PLACEMENTS.map(([k, label, hint]) => <label key={k} className="inl" title={hint}><input type="checkbox" name="placements" value={k} defaultChecked={u ? u.placements.includes(k) : k === "updates" || k === "home"} /> {label}</label>)}
        </div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
          <label className="inl"><input type="checkbox" name="show_desktop" defaultChecked={u?.show_desktop ?? true} /> Show on computers</label>
          <label className="inl"><input type="checkbox" name="show_mobile" defaultChecked={u?.show_mobile ?? true} /> Show on phones</label>
          <label className="inl"><input type="checkbox" name="featured" defaultChecked={u?.featured} /> Featured</label>
        </div>
      </fieldset>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label>Starts (empty = now)<input type="datetime-local" name="publish_at" defaultValue={local(u?.publish_at ?? null)} /></label>
        <label>Ends (optional)<input type="datetime-local" name="expires_at" defaultValue={local(u?.expires_at ?? null)} /></label>
        <label>Priority (higher shows first)<input className="num" type="number" name="priority" min={0} max={999} defaultValue={u?.priority ?? 0} /></label>
      </div>
      <div>
        <b>Preview</b>
        <div className="upd-card" style={{ maxWidth: 300, marginTop: 6, pointerEvents: "none" }}>
          <span className="upd-img">{main && base ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={`${base}/storage/v1/object/public/offer-images/${main}`} alt="" /> : <em>{kind === "video" ? "Video" : "No picture yet"}</em>}</span>
          <span className="upd-body"><small className="upd-type">{kind === "video" ? "Video" : "Update"}</small><b>{title || "Your title"}</b>{excerpt && <span className="upd-ex">{excerpt}</span>}</span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="submit" name="intent" value="draft" className="sec">Save draft</button>
        <button type="submit" name="intent" value="publish">Publish now</button>
        <button type="submit" name="intent" value="schedule" className="sec">Schedule (uses &ldquo;Starts&rdquo;)</button>
        {u && u.status === "published" && <a className="btn sec" href={`/updates/${u.slug}`} target="_blank" rel="noreferrer">View on website</a>}
        {u && <small className="adm-muted">Address: /updates/{u.slug}</small>}
      </div>
    </form>
  );
}

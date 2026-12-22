"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { reelVideoUrl } from "@/lib/supabase/env";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const img = (n: string) => `${base}/storage/v1/object/public/offer-images/${n}`;
/** Pictures (several, first one is the main poster, reorderable) and one optional video. Names are kept in hidden fields. */
export default function UpdateMedia({ images, video, onChange }: { images: string[]; video: string; onChange: (m: { images: string[]; video: string }) => void }) {
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); const next = [...images]; const list = Array.from(files).slice(0, 10 - images.length);
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setMsg(`${f.name}: only JPG, PNG or WebP.`); continue; }
      if (f.size > 12 * 1024 * 1024) { setMsg(`${f.name} is bigger than 12 MB.`); continue; }
      setMsg(`Uploading picture ${i + 1} of ${list.length}…`);
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
        const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.88));
        const name = "upd-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
        const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
        if (error) throw error;
        next.push(name); onChange({ images: [...next], video });
      } catch { setMsg(`Could not upload ${f.name}. Try again.`); }
    }
    setBusy(false); setMsg((m) => (m.startsWith("Uploading") ? "Pictures ready. Save the post to keep them." : m));
  }
  async function addVideo(f?: File) {
    if (!f) return;
    if (f.size > 30 * 1024 * 1024) { setMsg("That video is bigger than 30 MB."); return; }
    if (!/^video\/(mp4|webm|quicktime)$/.test(f.type)) { setMsg("Please choose an MP4 video."); return; }
    setBusy(true); setMsg("Uploading the video… please wait.");
    const name = `updates/${crypto.randomUUID().replace(/-/g, "")}.${f.type === "video/webm" ? "webm" : "mp4"}`;
    const { error } = await browserClient().storage.from("reel-videos").upload(name, f, { contentType: f.type === "video/quicktime" ? "video/mp4" : f.type });
    setBusy(false);
    if (error) { setMsg("Video upload failed. Check your internet and try again."); return; }
    onChange({ images, video: name }); setMsg("Video ready. Save the post to keep it.");
  }
  const move = (i: number, d: number) => { const n = [...images]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange({ images: n, video }); };
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <input type="hidden" name="images" value={images.join(",")} /><input type="hidden" name="video_path" value={video} />
      <div><b>Pictures</b> <small className="adm-muted">The first one is the main poster. It is shown whole, never cropped. Up to 10.</small></div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {images.map((n, i) => (
          <figure key={n} style={{ margin: 0, width: 120 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img(n)} alt={`Picture ${i + 1}`} style={{ width: 120, height: 120, objectFit: "contain", background: "var(--panel2)", borderRadius: 8, border: i === 0 ? "2px solid var(--adm-accent)" : "1px solid var(--line)" }} />
            <figcaption style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4, fontSize: 12 }}>
              {i === 0 ? <b>Main</b> : <button type="button" className="sec sm" onClick={() => move(i, -i)}>Make main</button>}
              <button type="button" className="sec sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">&larr;</button>
              <button type="button" className="sec sm" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Move later">&rarr;</button>
              <button type="button" className="danger sm" onClick={() => onChange({ images: images.filter((x) => x !== n), video })}>Remove</button>
            </figcaption>
          </figure>
        ))}
      </div>
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || images.length >= 10} onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} aria-label="Add pictures" />
      <div><b>Video</b> <small className="adm-muted">Optional. MP4 up to 30 MB. Plays with controls, never with sound by itself.</small></div>
      {video && <video src={reelVideoUrl(video) ?? undefined} controls muted playsInline preload="metadata" style={{ maxWidth: 240, maxHeight: 300, borderRadius: 10, background: "#000" }} />}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={busy} onChange={(e) => { addVideo(e.target.files?.[0]); e.target.value = ""; }} aria-label="Choose a video" />
        {video && <button type="button" className="sec" onClick={() => onChange({ images, video: "" })}>Remove video</button>}
      </div>
      <small role="status" className="adm-muted">{msg}</small>
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { createUploadReel } from "@/app/admin/actions";

const MAX_MB = 50; // the storage bucket's own limit
/** Poster picture from a frame of the video, as a small WebP. */
export async function frameThumb(video: HTMLVideoElement): Promise<Blob | null> {
  const w = video.videoWidth, h = video.videoHeight; if (!w || !h) return null;
  const k = Math.min(1, 720 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d")!.drawImage(video, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/webp", 0.82));
}
export async function uploadThumb(blob: Blob): Promise<string> {
  const name = "rthumb-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
  const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
  if (error) throw error;
  return name;
}
async function shrinkImage(f: File): Promise<Blob> {
  const bmp = await createImageBitmap(f), k = Math.min(1, 720 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const b: Blob | null = await new Promise((r) => c.toBlob(r, "image/webp", 0.82)); if (!b) throw new Error("x"); return b;
}
/** Uploads with a real progress bar (XHR gives upload progress, the storage client does not). */
export function putVideo(path: string, file: File, onProgress: (n: number) => void): Promise<void> {
  return new Promise(async (resolve, reject) => {
    const { data } = await browserClient().auth.getSession(), token = data.session?.access_token;
    if (!token) return reject(new Error("Please sign in again."));
    const x = new XMLHttpRequest();
    x.open("POST", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/reel-videos/${path}`);
    x.setRequestHeader("Authorization", `Bearer ${token}`); x.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "");
    x.setRequestHeader("Content-Type", file.type); x.setRequestHeader("x-upsert", "false");
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error(x.status === 413 ? `The video is too big (limit ${MAX_MB} MB).` : "Upload failed. Try again.")));
    x.onerror = () => reject(new Error("Upload failed. Check your internet and try again."));
    x.send(file);
  });
}
export const videoExt = (f: File) => (f.type === "video/quicktime" || /\.mov$/i.test(f.name) ? "mov" : f.type === "video/webm" ? "webm" : "mp4");
export const okVideo = (f: File) => /^video\/(mp4|quicktime|webm)$/.test(f.type) || /\.(mp4|mov)$/i.test(f.name);

/** New reel from a video file: preview, optional thumbnail (own picture or a frame), progress, then it is saved as a draft. */
export default function ReelUpload() {
  const router = useRouter(), vid = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null), [url, setUrl] = useState(""), [title, setTitle] = useState(""), [thumb, setThumb] = useState<Blob | null>(null), [thumbUrl, setThumbUrl] = useState("");
  const [pct, setPct] = useState(0), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => { if (!thumb) { setThumbUrl(""); return; } const u = URL.createObjectURL(thumb); setThumbUrl(u); return () => URL.revokeObjectURL(u); }, [thumb]);
  function choose(f?: File) {
    if (!f) return;
    if (!okVideo(f)) { setMsg("Please choose an MP4 or MOV video."); return; }
    if (f.size > MAX_MB * 1024 * 1024) { setMsg(`That video is ${(f.size / 1048576).toFixed(0)} MB. The limit is ${MAX_MB} MB. Export a smaller one (a normal reel is 5 to 20 MB).`); return; }
    setFile(f); setUrl(URL.createObjectURL(f)); setThumb(null); setMsg(""); setPct(0);
  }
  const reset = () => { setFile(null); setUrl(""); setThumb(null); setTitle(""); setPct(0); setMsg(""); };
  async function useFrame() { const v = vid.current; if (!v) return; try { setThumb(await frameThumb(v)); setMsg("Thumbnail taken from the current frame."); } catch { setMsg("Could not take a frame from this video."); } }
  async function save() {
    if (!file) return;
    setBusy(true); setMsg(""); setPct(0);
    const path = `up-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${videoExt(file)}`;
    try {
      await putVideo(path, file, setPct);
      let tp = ""; if (thumb) tp = await uploadThumb(thumb);
      const r = await createUploadReel(title, path, tp);
      if (!r.ok) { await browserClient().storage.from("reel-videos").remove([path]); throw new Error(r.error ?? "Could not save"); }
      setMsg("Saved as a draft. Add the fish and plants below, then publish it."); reset(); router.refresh();
    } catch (e) { setMsg(e instanceof Error ? e.message : "Upload failed."); }
    setBusy(false);
  }
  return (
    <div className="adm-card" style={{ display: "grid", gap: 12 }}>
      {!file ? (
        <div>
          <input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov" onChange={(e) => choose(e.target.files?.[0])} aria-label="Choose a video file" />
          <p className="adm-muted" style={{ margin: "6px 0 0" }}>MP4 or MOV, up to {MAX_MB} MB. Works from a phone or a computer. The video is saved as a draft until you publish it.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,200px) minmax(0,1fr)", gap: 16, alignItems: "start" }} className="ru-grid">
          <video ref={vid} src={url} controls muted playsInline style={{ width: "100%", aspectRatio: "9 / 16", objectFit: "cover", borderRadius: 12, background: "#000" }} />
          <div style={{ display: "grid", gap: 10 }}>
            <label>Title<input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="For example New batch of koi guppies" /></label>
            <div>
              <b>Thumbnail</b>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
                <button type="button" className="sec" onClick={useFrame} disabled={busy}>Use the current frame</button>
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setThumb(await shrinkImage(f)); } catch { setMsg("That picture could not be read."); } } }} aria-label="Choose a thumbnail picture" />
                {thumb && <button type="button" className="sec sm" onClick={() => setThumb(null)}>Remove</button>}
              </div>
              {thumbUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={thumbUrl} alt="Thumbnail preview" style={{ height: 90, marginTop: 8, borderRadius: 8 }} /> : <small className="adm-muted">Pause the preview on a good moment, then press Use the current frame. Without a thumbnail the first frame is shown.</small>}
            </div>
            {busy && <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height: 10, background: "var(--sec)", borderRadius: 99, overflow: "hidden" }}><div style={{ width: pct + "%", height: "100%", background: "var(--accent)", transition: "width .2s" }} /></div>}
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" onClick={save} disabled={busy}>{busy ? `Uploading ${pct}%` : "Upload video"}</button>
              <button type="button" className="sec" onClick={reset} disabled={busy}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      <small role="status" className="adm-muted">{msg}</small>
    </div>
  );
}

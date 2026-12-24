"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { setReelVideo } from "@/app/admin/actions";
import { putVideo, okVideo, videoExt } from "./ReelUpload";

// Uploads the reel's video file straight from the browser to storage (up to 50 MB), then links it to the reel.
export default function ReelVideoUploader({ id, has }: { id: string; has: boolean }) {
  const ref = useRef<HTMLInputElement>(null), router = useRouter();
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [pct, setPct] = useState(0);
  async function go(file?: File) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { setMsg("That video is bigger than 50 MB. Send a smaller one (a normal reel is 5 to 20 MB)."); return; }
    if (!okVideo(file)) { setMsg("Please choose an MP4 or MOV video."); return; }
    setBusy(true); setMsg(""); setPct(0);
    const path = `${id.slice(0, 8)}-${Date.now().toString(36)}.${videoExt(file)}`;
    try { await putVideo(path, file, setPct); } catch (e) { setBusy(false); setMsg(e instanceof Error ? e.message : "Upload failed."); return; }
    const fd = new FormData(); fd.set("id", id); fd.set("path", path);
    const r = await setReelVideo(fd);
    setBusy(false);
    setMsg(r?.ok ? "Video added. It now plays on the website." : r?.error ?? "Could not save");
    if (ref.current) ref.current.value = "";
    router.refresh();
  }
  return (
    <div>
      <input ref={ref} type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov" disabled={busy} onChange={(e) => go(e.target.files?.[0])} aria-label="Choose the reel video file" />
      {busy && <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, background: "var(--sec)", borderRadius: 99, overflow: "hidden", margin: "6px 0" }}><div style={{ width: pct + "%", height: "100%", background: "var(--accent)" }} /></div>}
      <p className="adm-muted" role="status">{msg || (has ? "A video is set. Choose another file to replace it." : "Upload the MP4 of this reel (save it from your phone or editor). Up to 50 MB.")}</p>
    </div>
  );
}

"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { setReelVideo } from "@/app/admin/actions";

// Uploads the reel's video file straight from the browser to storage (up to 50 MB), then links it to the reel.
export default function ReelVideoUploader({ id, has }: { id: string; has: boolean }) {
  const ref = useRef<HTMLInputElement>(null), router = useRouter();
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function go(file?: File) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { setMsg("That video is bigger than 50 MB. Send a smaller one (a normal reel is 5 to 20 MB)."); return; }
    if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) { setMsg("Please choose an MP4 video."); return; }
    const ext = file.type === "video/webm" ? "webm" : "mp4";
    setBusy(true); setMsg("Uploading… please wait, this can take a minute.");
    const path = `${id.slice(0, 8)}-${Date.now().toString(36)}.${ext}`;
    const { error } = await browserClient().storage.from("reel-videos").upload(path, file, { contentType: file.type, upsert: false });
    if (error) { setBusy(false); setMsg("Upload failed. Check your internet and try again."); return; }
    const fd = new FormData(); fd.set("id", id); fd.set("path", path);
    const r = await setReelVideo(fd);
    setBusy(false);
    setMsg(r?.ok ? "Video added. It now plays on the website." : r?.error ?? "Could not save");
    if (ref.current) ref.current.value = "";
    router.refresh();
  }
  return (
    <div>
      <input ref={ref} type="file" accept="video/mp4,video/webm,video/quicktime" disabled={busy} onChange={(e) => go(e.target.files?.[0])} aria-label="Choose the reel video file" />
      <p className="adm-muted" role="status">{msg || (has ? "A video is set. Choose another file to replace it." : "Upload the MP4 of this reel (save it from your phone or editor). Up to 50 MB.")}</p>
    </div>
  );
}

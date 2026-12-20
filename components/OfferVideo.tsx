"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { reelVideoUrl } from "@/lib/supabase/env";

/** Optional video for an offer post. Uploaded from the browser (up to 30 MB); its name is kept in a hidden field for the form. */
export default function OfferVideo({ initial }: { initial?: string | null }) {
  const [path, setPath] = useState(initial ?? ""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function pick(file?: File) {
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) { setMsg("That video is bigger than 30 MB. Please send a shorter or smaller one."); return; }
    if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) { setMsg("Please choose an MP4 video."); return; }
    const ext = file.type === "video/webm" ? "webm" : "mp4";
    setBusy(true); setMsg("Uploading… please wait.");
    const name = `offers/${crypto.randomUUID().replace(/-/g, "")}.${ext}`;
    const { error } = await browserClient().storage.from("reel-videos").upload(name, file, { contentType: file.type === "video/quicktime" ? "video/mp4" : file.type });
    setBusy(false);
    if (error) { setMsg("Upload failed. Check your internet and try again."); return; }
    setPath(name); setMsg("Video ready. Save the offer to keep it.");
  }
  const url = reelVideoUrl(path);
  return (
    <div>
      <input type="hidden" name="video_path" value={path} />
      {url && <video src={url} muted playsInline controls preload="metadata" style={{ maxWidth: 200, maxHeight: 260, borderRadius: 10, display: "block", marginBottom: 8, background: "#000" }} />}
      <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} aria-label="Choose the offer video" />
      {path && <button type="button" className="sec" onClick={() => { setPath(""); setMsg("Video removed. Save the offer to keep this."); }}>Remove video</button>}
      <small role="status" style={{ display: "block", color: "var(--muted)" }}>{msg || "Optional. A short MP4 (up to 30 MB). It plays muted on the offer card; tapping opens it with sound."}</small>
    </div>
  );
}

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { addReviewVideos } from "@/app/admin/actions";

/** Adds customer videos: chosen in the browser, sent straight to storage, then listed. Up to 20 videos of up to 30 MB each. */
export default function ReviewVideoUpload() {
  const router = useRouter(), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function pick(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, 20); if (!list.length) return;
    const bad = list.find((f) => !/^video\/(mp4|webm|quicktime)$/.test(f.type) || f.size > 30 * 1024 * 1024);
    if (bad) { setMsg(`"${bad.name}" is not an MP4 video under 30 MB. Nothing was uploaded.`); return; }
    setBusy(true); const done: string[] = [];
    for (let i = 0; i < list.length; i++) {
      setMsg(`Uploading ${i + 1} of ${list.length}…`);
      const f = list[i], ext = f.type === "video/webm" ? "webm" : "mp4", name = `rv/${crypto.randomUUID().replace(/-/g, "")}.${ext}`;
      const { error } = await browserClient().storage.from("reel-videos").upload(name, f, { contentType: f.type === "video/quicktime" ? "video/mp4" : f.type });
      if (error) { setMsg(`Upload stopped at "${f.name}". Check your internet and try again.`); break; }
      done.push(name);
    }
    if (done.length) { const r = await addReviewVideos(done); setMsg(r.ok ? `${done.length} video${done.length > 1 ? "s" : ""} added.` : r.error ?? "Could not save"); router.refresh(); }
    setBusy(false);
  }
  return (
    <div>
      <input type="file" accept="video/mp4,video/webm,video/quicktime" multiple disabled={busy} onChange={(e) => { pick(e.target.files); e.target.value = ""; }} aria-label="Choose customer videos" />
      <small role="status" style={{ display: "block", color: "var(--muted)" }}>{msg || "Choose one or more MP4 videos (up to 30 MB each). Only add videos a customer sent you and agreed to show."}</small>
    </div>
  );
}

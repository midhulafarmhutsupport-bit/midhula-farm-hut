"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

/** For the owner: add the screenshots or photos a customer sent on WhatsApp (up to 4). They are made smaller, uploaded, and attached to the review. */
export default function AdminReviewMedia() {
  const [paths, setPaths] = useState<string[]>([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function pick(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type)).slice(0, 4 - paths.length);
    if (!files.length) return;
    setBusy(true); setMsg("Uploading…");
    const next = [...paths];
    for (const f of files) {
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
        const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.88));
        const name = "a/" + crypto.randomUUID().replace(/-/g, "") + ".webp";
        const { error } = await browserClient().storage.from("review-media").upload(name, blob, { contentType: "image/webp" });
        if (error) throw error; next.push(name);
      } catch { setMsg("One picture could not be uploaded."); }
    }
    setPaths(next); setBusy(false); setMsg(next.length ? `${next.length} picture${next.length > 1 ? "s" : ""} ready.` : msg);
  }
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return (
    <div>
      <input type="hidden" name="media" value={paths.join(",")} />
      <label>WhatsApp screenshots or photos from the customer (up to 4)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || paths.length >= 4} onChange={(e) => { pick(e.target.files); e.target.value = ""; }} /></label>
      {paths.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>{paths.map((p) => (/* eslint-disable-next-line @next/next/no-img-element */ <span key={p} style={{ position: "relative" }}><img src={`${base}/storage/v1/object/public/review-media/${p}`} alt="" width={80} height={80} style={{ objectFit: "cover", borderRadius: 8 }} /><button type="button" onClick={() => setPaths((x) => x.filter((y) => y !== p))} aria-label="Remove this picture" style={{ position: "absolute", top: -6, right: -6 }}>×</button></span>))}</div>}
      <small role="status" style={{ color: "var(--muted)" }}>{msg}</small>
    </div>
  );
}

"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
/** Cover picture for a blog post. Shrunk in the browser, uploaded, and its name kept in a hidden field. */
export default function BlogCover({ initial }: { initial?: string | null }) {
  const [path, setPath] = useState(initial ?? ""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function pick(file?: File) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setMsg("Please choose a JPG, PNG or WEBP picture."); return; }
    setBusy(true); setMsg("Preparing the picture…");
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.86));
      const name = "blog-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
      setMsg("Uploading…");
      const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
      if (error) throw error;
      setPath(name); setMsg("Picture ready. Save the post to keep it.");
    } catch { setMsg("Could not upload the picture. Try another one."); }
    setBusy(false);
  }
  return (
    <div>
      <input type="hidden" name="cover_path" value={path} />
      {path && base && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`${base}/storage/v1/object/public/offer-images/${path}`} alt="Cover preview" style={{ display: "block", maxWidth: 260, borderRadius: 10, marginBottom: 8 }} />}
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} aria-label="Choose the cover picture" />
      {path && <button type="button" className="sec" onClick={() => { setPath(""); setMsg("Cover removed. Save the post to keep this."); }}>Remove cover</button>}
      <small role="status" style={{ display: "block", color: "var(--muted)" }}>{msg || "A wide picture (3:2) looks best."}</small>
    </div>
  );
}

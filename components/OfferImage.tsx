"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
/** Choose the offer poster. It is made smaller in the browser, uploaded, and its name is kept in a hidden field for the form. */
export default function OfferImage({ initial }: { initial?: string | null }) {
  const [path, setPath] = useState(initial ?? ""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function pick(file?: File) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setMsg("Please choose a JPG, PNG or WEBP picture."); return; }
    setBusy(true); setMsg("Preparing the picture…");
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.86));
      const name = crypto.randomUUID().replace(/-/g, "") + ".webp";
      setMsg("Uploading…");
      const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
      if (error) throw error;
      setPath(name); setMsg("Picture ready.");
    } catch { setMsg("Could not upload the picture. Try another one."); }
    setBusy(false);
  }
  return (
    <div className="oi">
      <input type="hidden" name="image_path" value={path} />
      {path && base && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`${base}/storage/v1/object/public/offer-images/${path}`} alt="Offer poster preview" style={{ maxWidth: 180, borderRadius: 10, display: "block", marginBottom: 8 }} />}
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} aria-label="Choose the offer picture" />
      {path && <button type="button" className="sec" onClick={() => { setPath(""); setMsg("Picture removed. Save the offer to keep this."); }}>Remove picture</button>}
      <small role="status" style={{ display: "block", color: "var(--muted)" }}>{msg || "The poster you post on Instagram works well. Tall or square pictures look best."}</small>
    </div>
  );
}

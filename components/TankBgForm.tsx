"use client";
import { useState, useTransition } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { saveTankBg } from "@/app/admin/actions";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const DEFAULT_SRC = "/tanks/day-planted.jpg";
/** Picture shown behind the fish: the live aquarium and (optionally) the fish cards. */
export default function TankBgForm({ initial, cards }: { initial: string | null; cards: boolean }) {
  const [path, setPath] = useState(initial ?? ""), [on, setOn] = useState(cards), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [pending, start] = useTransition();
  const src = path && base ? `${base}/storage/v1/object/public/offer-images/${path}` : DEFAULT_SRC;
  async function pick(f?: File) {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setMsg("Please choose a JPG, PNG or WEBP picture."); return; }
    setBusy(true); setMsg("Preparing the picture…");
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.85));
      const name = "tank-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
      const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
      if (error) throw error;
      setPath(name); setMsg("Picture ready. Press Save to put it on the website.");
    } catch { setMsg("Could not upload the picture. Try another one."); }
    setBusy(false);
  }
  const save = () => start(async () => { try { const r = await saveTankBg(path, on); setMsg(r.ok ? "Saved. The website has the new background within a minute." : r.error ?? "Could not save"); } catch { setMsg("Could not save. Please try again."); } });
  return (
    <div className="adm-card">
      <h2 style={{ marginTop: 0 }}>Aquarium background</h2>
      <p className="adm-muted">The picture behind the swimming fish. It is used in the live aquarium and behind fish on the catalogue cards. A wide, green planted-tank picture works best.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Aquarium background preview" style={{ width: "100%", maxWidth: 420, aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 12 }} />
      <p><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} aria-label="Choose the aquarium background picture" />{" "}
        {path && <button type="button" className="sec" onClick={() => { setPath(""); setMsg("Back to the built-in background. Press Save."); }}>Use built-in</button>}</p>
      <p><label className="inl"><input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); setMsg(""); }} />Also show it behind fish on the catalogue cards</label></p>
      <button type="button" disabled={busy || pending} onClick={save}>Save background</button> <small role="status" className="adm-muted">{msg}</small>
    </div>
  );
}

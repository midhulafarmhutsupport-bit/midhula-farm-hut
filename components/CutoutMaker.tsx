"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { autoCutout } from "@/lib/cutout";
import { setCutout } from "@/app/admin/actions";

/** Swimming picture of one fish: pick a photo, the fish is cut out automatically in the browser, preview on the tank, then Use. */
export default function CutoutMaker({ slug, current, bg, photo }: { slug: string; current?: string | null; bg: string; photo?: string | null }) {
  const router = useRouter(), file = useRef<File | null>(null), blobRef = useRef<Blob | null>(null);
  const [prev, setPrev] = useState<string>(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [left, setLeft] = useState(false), [strength, setStrength] = useState(50), [keepDark, setKeepDark] = useState(false);
  async function run(f: File, s: number, kd = keepDark) {
    setBusy(true); setMsg("Cutting out the fish…");
    const r = await autoCutout(f, s, kd);
    if (r.ok) { blobRef.current = r.blob; setPrev((o) => { if (o) URL.revokeObjectURL(o); return r.url; }); setMsg("Check the picture. If an edge is rough or part of the fish is missing, change the strength."); }
    else { blobRef.current = null; setPrev(""); setMsg((r as { reason: string }).reason); }
    setBusy(false);
  }
  async function again() {
    if (!photo) return;
    setBusy(true); setMsg("Reading the product photo…");
    try { const b = await (await fetch(photo)).blob(); const f = new File([b], "photo", { type: b.type || "image/jpeg" }); file.current = f; await run(f, strength); }
    catch { setMsg("Could not read that photo here. Choose the photo file instead."); setBusy(false); }
  }
  async function use() {
    if (!blobRef.current) return;
    setBusy(true); setMsg("Saving…");
    try {
      const name = `cut-${slug}-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}.webp`;
      const { error } = await browserClient().storage.from("offer-images").upload(name, blobRef.current, { contentType: "image/webp" });
      if (error) throw error;
      const r = await setCutout(slug, name, left);
      if (!r.ok) throw new Error(r.error);
      setMsg("Saved. The fish now swims in the aquarium (live within a minute)."); setPrev(""); router.refresh();
    } catch { setMsg("Could not save. Please try again."); }
    setBusy(false);
  }
  async function remove() { setBusy(true); const r = await setCutout(slug, "", false); setMsg(r.ok ? "Removed." : r.error ?? "Could not remove"); setBusy(false); router.refresh(); }
  return (
    <div className="cutmk">
      <p className="adm-muted" style={{ margin: "6px 0" }}><b>Swimming picture (auto cut-out)</b>. Choose a photo with a plain background. Only the fish is kept.</p>
      {current && <p style={{ margin: "4px 0" }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={current} alt="Current cut-out" style={{ height: 56, background: `#0f3d2e url(${bg}) center/cover`, borderRadius: 8 }} /> <button type="button" className="danger sm" disabled={busy} onClick={remove}>Remove cut-out</button></p>}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "8px 0" }}>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label={`Photo to cut out for ${slug}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) { file.current = f; run(f, strength); } }} style={{ maxWidth: "100%" }} />
        {photo && <><span className="adm-muted">or</span><button type="button" disabled={busy} onClick={again} style={{ width: "auto", whiteSpace: "nowrap", flex: "0 0 auto" }}>Use this product&apos;s photo</button></>}
      </div>
      <label style={{ display: "block", marginTop: 6 }}>Strength {strength}<input type="range" min={10} max={100} value={strength} disabled={busy} onChange={(e) => setStrength(+e.target.value)} onPointerUp={() => file.current && run(file.current, strength)} onKeyUp={() => file.current && run(file.current, strength)} /></label>
      <label className="inl"><input type="checkbox" checked={keepDark} disabled={busy} onChange={(e) => { setKeepDark(e.target.checked); if (file.current) run(file.current, strength, e.target.checked); }} />Keep the dark or black parts of the fish (use this if the middle of the fish goes missing)</label>
      <label className="inl"><input type="checkbox" checked={left} onChange={(e) => setLeft(e.target.checked)} />This fish faces left</label>
      {prev && <div style={{ margin: "8px 0" }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={prev} alt="Cut-out preview" style={{ maxWidth: 260, width: "100%", background: `#0f3d2e url(${bg}) center/cover`, borderRadius: 10, padding: 8, transform: left ? "scaleX(-1)" : undefined }} /><br /><button type="button" disabled={busy} onClick={use}>Use this cut-out</button></div>}
      <small role="status" className="adm-muted" style={{ display: "block" }}>{msg}</small>
    </div>
  );
}

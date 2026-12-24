"use client";
import { useState, useTransition } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { saveTankBg, saveTankBgs } from "@/app/admin/actions";
import { TANKS } from "@/lib/tanks";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const DEFAULT_SRC = TANKS[0].src;
const url = (p: string) => { const b = /^builtin:(.+)$/.exec(p); if (b) return TANKS.find((t) => t.id === b[1])?.src ?? ""; return p && base ? `${base}/storage/v1/object/public/offer-images/${p}` : ""; };

/** One picker: uploads a resized picture straight to storage and hands the file name back. */
function Pick({ label, hint, path, setPath, fallback, setMsg, setBusy, busy, children }: { children?: React.ReactNode; label: string; hint: string; path: string; setPath: (p: string) => void; fallback: string; setMsg: (m: string) => void; setBusy: (b: boolean) => void; busy: boolean }) {
  async function pick(f?: File) {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setMsg("Please choose a JPG, PNG or WEBP picture."); return; }
    setBusy(true); setMsg("Uploading…");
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
  return (
    <div style={{ flex: "1 1 260px", minWidth: 0 }}>
      <b>{label}</b>
      <p className="adm-muted" style={{ margin: "2px 0 8px" }}>{hint}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url(path) || fallback} alt={`${label} preview`} style={{ width: "100%", maxWidth: 360, aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 12 }} />
      <div role="group" aria-label={`${label}: built-in pictures`} style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0 4px" }}>
        {TANKS.map((t) => { const on = path === "builtin:" + t.id || false; return (
          <button type="button" key={t.id} className="sec" aria-pressed={on} title={t.name} onClick={() => { setPath("builtin:" + t.id); setMsg(`${t.name} chosen. Press Save.`); }} style={{ padding: 0, width: 84, height: 52, borderRadius: 10, overflow: "hidden", border: on ? "3px solid var(--accent, #d92383)" : "2px solid transparent", background: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.src} alt={t.name} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </button>); })}
      </div>
      <p><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} aria-label={`Choose ${label}`} />{" "}
        {path && <button type="button" className="sec" onClick={() => { setPath(""); setMsg("Back to the built-in picture. Press Save."); }}>Reset to original</button>}</p>
      {children}
    </div>
  );
}

/** Two separate pictures: one behind the swimming fish in the aquarium, one behind fish on the catalogue cards. */
export default function TankBgForm({ tank, card, cards, extras = [] }: { tank: string | null; card: string | null; cards: boolean; extras?: string[] }) {
  const [ex, setEx] = useState<string[]>(extras), [exMsg, setExMsg] = useState(""), [exBusy, setExBusy] = useState(false);
  async function addExtra(file?: File) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setExMsg("Please choose a JPG, PNG or WEBP picture."); return; }
    setExBusy(true); setExMsg("Uploading…");
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.85));
      const name = "tank-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
      const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
      if (error) throw error;
      const next = [...ex, name]; const r = await saveTankBgs(next);
      if (r.ok) { setEx(next); setExMsg("Added. Visitors can pick it with Change tank."); } else setExMsg(r.error ?? "Could not save");
    } catch { setExMsg("Could not upload the picture. Try another one."); }
    setExBusy(false);
  }
  async function removeExtra(name: string) {
    const next = ex.filter((x) => x !== name); setExBusy(true);
    const r = await saveTankBgs(next);
    if (r.ok) { setEx(next); setExMsg("Removed."); } else setExMsg(r.error ?? "Could not save");
    setExBusy(false);
  }
  const [t, setT] = useState(tank ?? ""), [c, setC] = useState(card ?? ""), [on, setOn] = useState(cards), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [pending, start] = useTransition();
  const save = () => start(async () => { try { const r = await saveTankBg(t, c, on); setMsg(r.ok ? "Saved. The website has it within a minute." : r.error ?? "Could not save"); } catch { setMsg("Could not save. Please try again."); } });
  return (
    <div className="adm-card">
      <h2 style={{ marginTop: 0 }}>Background pictures</h2>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <Pick label="Aquarium background" hint="Behind the swimming fish in the live aquarium." path={t} setPath={setT} fallback={DEFAULT_SRC} setMsg={setMsg} setBusy={setBusy} busy={busy} />
        <Pick label="Product card background" hint="Behind fish on the catalogue cards. Empty = same as the aquarium." path={c} setPath={setC} fallback={url(t) || DEFAULT_SRC} setMsg={setMsg} setBusy={setBusy} busy={busy}>
          <p><label className="inl"><input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); setMsg(""); }} />Show this background behind fish on the catalogue cards</label></p>
        </Pick>
      </div>
      <button type="button" disabled={busy || pending} onClick={save}>Save backgrounds</button> <small role="status" className="adm-muted">{msg}</small>
      <hr style={{ margin: "18px 0", border: 0, borderTop: "1px solid var(--line, #2a3044)" }} />
      <b>More aquarium pictures</b>
      <p className="adm-muted" style={{ margin: "2px 0 8px" }}>Extra pictures visitors can switch to with Change tank, up to 4. The two original tanks are always there.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
        {ex.map((n) => (
          <figure key={n} style={{ margin: 0, width: 150 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url(n)} alt="Extra aquarium picture" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 10 }} />
            <button type="button" className="danger sm" disabled={exBusy} onClick={() => removeExtra(n)}>Remove</button>
          </figure>
        ))}
        {!ex.length && <span className="adm-muted">None added.</span>}
      </div>
      {ex.length < 4 ? <input type="file" accept="image/jpeg,image/png,image/webp" disabled={exBusy} onChange={(e) => { addExtra(e.target.files?.[0]); e.target.value = ""; }} aria-label="Add an aquarium picture" /> : <small className="adm-muted">Limit reached. Remove one to add another.</small>}
      <small role="status" className="adm-muted"> {exMsg}</small>
    </div>
  );
}

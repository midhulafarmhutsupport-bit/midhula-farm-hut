"use client";
import { useState, useTransition } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { saveHero } from "@/app/admin/actions";
import { HERO_DEFAULT, heroImg, type Hero, type HeroBtn, type HeroSlide } from "@/lib/hero";

const blank = (): HeroSlide => ({ img: "", title: "", sub: "", tag: "", align: "left", overlay: 35, b1: { label: "Shop now", kind: "catalogue", url: "" }, b2: { label: "Order on WhatsApp", kind: "whatsapp", url: "" } });
const KIND: [HeroBtn["kind"], string][] = [["none", "No button"], ["catalogue", "Go to catalogue"], ["offers", "Go to offers"], ["whatsapp", "Order on WhatsApp"], ["url", "Open a link"]];

function Btn({ b, set, name }: { b: HeroBtn; set: (b: HeroBtn) => void; name: string }) {
  return (
    <fieldset style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 10, margin: 0, display: "grid", gap: 6 }}>
      <legend>{name}</legend>
      <select value={b.kind} onChange={(e) => set({ ...b, kind: e.target.value as HeroBtn["kind"] })} aria-label={`${name} action`}>{KIND.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      {b.kind !== "none" && <input value={b.label} maxLength={30} placeholder="Button words" onChange={(e) => set({ ...b, label: e.target.value })} aria-label={`${name} words`} />}
      {b.kind === "url" && <input value={b.url} maxLength={300} placeholder="https://… or /offers" onChange={(e) => set({ ...b, url: e.target.value })} aria-label={`${name} link`} />}
    </fieldset>
  );
}

export default function HeroForm({ initial }: { initial: Hero }) {
  const [h, setH] = useState<Hero>({ ...HERO_DEFAULT, ...initial }), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [pending, start] = useTransition();
  const upd = (k: number, p: Partial<HeroSlide>) => setH((o) => ({ ...o, slides: o.slides.map((s, j) => (j === k ? { ...s, ...p } : s)) }));
  const move = (k: number, d: number) => setH((o) => { const a = [...o.slides], j = k + d; if (j < 0 || j >= a.length) return o; [a[k], a[j]] = [a[j], a[k]]; return { ...o, slides: a }; });
  async function upload(k: number, f?: File) {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setMsg("Please choose a JPG, PNG or WEBP picture."); return; }
    setBusy(true); setMsg("Uploading…");
    try {
      const bmp = await createImageBitmap(f), s = Math.min(1, 1920 / bmp.width);
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.85));
      const name = "hero-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
      const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
      if (error) throw error;
      upd(k, { img: name }); setMsg("Picture ready. Press Save.");
    } catch { setMsg("Could not upload the picture. Try another one."); }
    setBusy(false);
  }
  const save = () => start(async () => { try { const r = await saveHero(JSON.stringify(h)); setMsg(r.ok ? "Saved. The website has it within a minute." : r.error ?? "Could not save"); } catch { setMsg("Could not save. Please try again."); } });
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="adm-card" style={{ display: "grid", gap: 10 }}>
        <label className="inl"><input type="checkbox" checked={h.on} onChange={(e) => setH({ ...h, on: e.target.checked })} /> Show the hero banner on the website</label>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <label>Effect<select value={h.effect} onChange={(e) => setH({ ...h, effect: e.target.value as Hero["effect"] })}><option value="fade">Fade</option><option value="slide">Slide</option><option value="zoom">Fade and zoom</option></select></label>
          <label>Seconds per slide<input type="number" min={3} max={15} value={h.interval} onChange={(e) => setH({ ...h, interval: Number(e.target.value) })} style={{ width: 90 }} /></label>
          <label>Height<select value={h.height} onChange={(e) => setH({ ...h, height: e.target.value as Hero["height"] })}><option value="s">Small</option><option value="m">Medium</option><option value="l">Large</option></select></label>
        </div>
        <label className="inl"><input type="checkbox" checked={h.arrows} onChange={(e) => setH({ ...h, arrows: e.target.checked })} /> Show arrows</label>
        <label className="inl"><input type="checkbox" checked={h.dots} onChange={(e) => setH({ ...h, dots: e.target.checked })} /> Show dots</label>
      </div>
      {h.slides.map((s, k) => (
        <div className="adm-card" key={k} style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><b>Slide {k + 1}</b>
            <span><button type="button" className="sec sm" disabled={k === 0} onClick={() => move(k, -1)}>Move up</button> <button type="button" className="sec sm" disabled={k === h.slides.length - 1} onClick={() => move(k, 1)}>Move down</button> <button type="button" className="danger sm" onClick={() => setH((o) => ({ ...o, slides: o.slides.filter((_, j) => j !== k) }))}>Remove</button></span></div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 240px", minWidth: 0 }}>
              {s.img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={heroImg(s.img)} alt={`Slide ${k + 1} picture`} style={{ width: "100%", aspectRatio: "16 / 7", objectFit: "cover", borderRadius: 10 }} /> : <p className="adm-muted">No picture yet. Use a wide picture (about 1920 × 800).</p>}
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => upload(k, e.target.files?.[0])} aria-label={`Picture for slide ${k + 1}`} />
              <label style={{ display: "block" }}>Dark cover over the picture {s.overlay}%<input type="range" min={0} max={80} value={s.overlay} onChange={(e) => upd(k, { overlay: Number(e.target.value) })} /></label>
            </div>
            <div style={{ flex: "2 1 300px", minWidth: 0, display: "grid", gap: 8 }}>
              <label>Small label (optional)<input value={s.tag} maxLength={30} onChange={(e) => upd(k, { tag: e.target.value })} placeholder="New arrivals" /></label>
              <label>Heading<input value={s.title} maxLength={90} onChange={(e) => upd(k, { title: e.target.value })} placeholder="Healthy ornamental fish, from our farm" /></label>
              <label>Words under the heading<input value={s.sub} maxLength={200} onChange={(e) => upd(k, { sub: e.target.value })} /></label>
              <label>Text position<select value={s.align} onChange={(e) => upd(k, { align: e.target.value as HeroSlide["align"] })}><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option></select></label>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}><Btn name="Button 1" b={s.b1} set={(b) => upd(k, { b1: b })} /><Btn name="Button 2" b={s.b2} set={(b) => upd(k, { b2: b })} /></div>
        </div>
      ))}
      {h.slides.length < 6 && <div><button type="button" className="sec" onClick={() => setH((o) => ({ ...o, slides: [...o.slides, blank()] }))}>+ Add a slide</button></div>}
      <div><button type="button" disabled={busy || pending} onClick={save}>Save hero banner</button> <small role="status" className="adm-muted">{msg}</small></div>
    </div>
  );
}

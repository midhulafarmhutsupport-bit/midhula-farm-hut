"use client";
import { useState, useTransition } from "react";
import { saveTheme } from "@/app/admin/actions";
import { BODY_FONTS, HEAD_FONTS, THEME_DEFAULT, THEME_PRESETS, fontHref, previewVars, type Theme } from "@/lib/theme";

/** Colours, fonts and default screen (dark / light) of the public website, with a live preview. Saved without reloading. */
export default function ThemeForm({ initial }: { initial: Theme }) {
  const [t, setT] = useState<Theme>(initial), [light, setLight] = useState(false), [msg, setMsg] = useState(""), [pending, start] = useTransition();
  const set = <K extends keyof Theme>(k: K, v: Theme[K]) => { setT((p) => ({ ...p, [k]: v })); setMsg(""); };
  const save = () => start(async () => { try { const r = await saveTheme(t); setMsg(r.ok ? "Saved. The website has the new look now." : r.error ?? "Could not save"); } catch { setMsg("Could not save. Please reload and sign in again."); } });
  const col = (k: "accent" | "accent2" | "bg" | "panel" | "text", label: string, hint: string) => (
    <label>{label}<input type="color" value={t[k]} onChange={(e) => set(k, e.target.value)} style={{ padding: 2, height: 40, width: "100%" }} /><small>{hint}</small></label>
  );
  const href = fontHref(t);
  const vars = previewVars(t, light) as React.CSSProperties;
  return (
    <div className="adm-card">
      {href && /* eslint-disable-next-line @next/next/no-page-custom-font */ <link rel="stylesheet" href={href} />}
      <div className="tpv" style={vars}>
        <div className="tpv-nav"><b>Midhula Farm Hut</b><span>Aquarium · Catalogue · Reviews</span></div>
        <div className="tpv-body">
          <span className="tpv-eye">Live now</span>
          <h3>Why Midhula Farm Hut</h3>
          <p>Every fish here is kept at our farm in Nooluvally, Thrissur. You talk to the farm, not a middleman.</p>
          <div className="tpv-row"><span className="tpv-btn">Order on WhatsApp</span><span className="tpv-chip">Guppies</span><span className="tpv-chip">Koi</span></div>
          <div className="tpv-card"><b>Red tuxedo</b><small>Ask price on WhatsApp</small></div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0" }}>
        <button type="button" className={light ? "sec sm" : "sm"} onClick={() => setLight(false)}>Preview dark</button>
        <button type="button" className={light ? "sm" : "sec sm"} onClick={() => setLight(true)}>Preview light</button>
        <small style={{ color: "var(--muted)", alignSelf: "center" }}>Quick looks:</small>
        {THEME_PRESETS.map((p) => <button key={p.name} type="button" className="sec sm" onClick={() => { setT({ ...t, ...p.t }); setMsg(""); }}>{p.name}</button>)}
      </div>
      <div className="adm-tkgrid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        {col("accent", "Brand colour", "Buttons, active tab, underline")}
        {col("accent2", "Deep shade", "Hover and small text on white")}
        {col("bg", "Page background", "Dark screen only")}
        {col("panel", "Card colour", "Dark screen only")}
        {col("text", "Text colour", "Dark screen only")}
        <label>Heading font<select value={t.fontHead} onChange={(e) => set("fontHead", e.target.value as Theme["fontHead"])}>{Object.entries(HEAD_FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</select></label>
        <label>Body font<select value={t.fontBody} onChange={(e) => set("fontBody", e.target.value as Theme["fontBody"])}>{Object.entries(BODY_FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</select></label>
        <label>Screen when a visitor first opens<select value={t.mode} onChange={(e) => set("mode", e.target.value as Theme["mode"])}><option value="dark">Dark</option><option value="light">Light (white)</option><option value="auto">Same as their phone</option></select><small>Visitors can switch with the sun / moon button.</small></label>
      </div>
      <div className="adm-card" style={{ marginTop: 12 }}>
        <small style={{ color: "var(--muted)" }}>Font preview (real fonts)</small>
        <h3 style={{ fontFamily: `${HEAD_FONTS[t.fontHead].css}, ${HEAD_FONTS[t.fontHead].fb}`, margin: "6px 0" }}>Find Your Perfect Aquarium Fish</h3>
        <p style={{ fontFamily: `${BODY_FONTS[t.fontBody].css}, ${BODY_FONTS[t.fontBody].fb}`, margin: 0 }}>Discover beautiful aquarium fish at Midhula Farm Hut.</p>
        <small style={{ color: "var(--muted)" }}>Recommended: Inter for body text and Manrope for headings. Pick the same font in both to use one font everywhere.</small>
      </div>
      <p style={{ color: "var(--muted)", fontSize: 13 }}>The light screen always uses white and soft grey; your main and second colour and the fonts carry over to it.</p>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save theme"}</button>
        <button type="button" className="sec" onClick={() => { setT(THEME_DEFAULT); setMsg(""); }}>Back to the Midhula look</button>
        <small role="status" style={{ color: "var(--muted)" }}>{msg}</small>
      </div>
    </div>
  );
}

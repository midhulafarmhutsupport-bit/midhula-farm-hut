"use client";
import { useEffect, useState } from "react";
import { ADM_ACCENTS, ADM_DEFAULT, readPrefs, savePrefs, type AdmPrefs } from "@/lib/admPrefs";

const Seg = <T extends string>({ value, set, opts, label }: { value: T; set: (v: T) => void; opts: [T, string][]; label: string }) => (
  <div className="adm-sw" role="group" aria-label={label}>{opts.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => set(v)}>{l}</button>)}</div>
);
/** Admin-only appearance. Every change applies at once and is remembered in this browser; the public website theme is not touched. */
export default function AppearanceForm() {
  const [p, setP] = useState<AdmPrefs>(ADM_DEFAULT), [ready, setReady] = useState(false);
  useEffect(() => { setP(readPrefs()); setReady(true); const on = (e: Event) => setP((e as CustomEvent).detail); window.addEventListener("adm-prefs", on); return () => window.removeEventListener("adm-prefs", on); }, []);
  const up = (patch: Partial<AdmPrefs>) => { const n = { ...p, ...patch }; setP(n); savePrefs(n); };
  return (
    <section className="adm-card" aria-labelledby="ap-h" style={{ opacity: ready ? 1 : .6 }}>
      <div className="adm-set">
        <div><h2 id="ap-h">Appearance</h2><p>How this admin panel looks on this device. It does not change the public website.</p></div>
        <div>
          <label>Colour theme</label>
          <Seg label="Colour theme" value={p.mode} set={(mode) => up({ mode })} opts={[["light", "Light"], ["dark", "Dark"], ["system", "System default"]]} />
          <label>Accent colour</label>
          <div className="adm-dots" role="group" aria-label="Accent colour">{ADM_ACCENTS.map((a) => <button key={a.hex} type="button" title={a.name} aria-label={a.name} aria-pressed={p.accent === a.hex} style={{ background: a.hex, backgroundColor: a.hex }} onClick={() => up({ accent: a.hex })} />)}</div>
          <label>Sidebar</label>
          <Seg label="Sidebar" value={p.sidebar} set={(sidebar) => up({ sidebar })} opts={[["dark", "Dark"], ["light", "Light"]]} />
          <label>Density</label>
          <Seg label="Density" value={p.density} set={(density) => up({ density })} opts={[["comfortable", "Comfortable"], ["compact", "Compact"]]} />
          <label>Text size</label>
          <Seg label="Text size" value={p.size} set={(size) => up({ size })} opts={[["s", "Small"], ["m", "Medium"], ["l", "Large"]]} />
          <div className="adm-card" style={{ marginTop: 18, marginBottom: 0 }} aria-label="Live preview">
            <b>Live preview</b>
            <p className="adm-muted" style={{ margin: "4px 0 10px" }}>This card, the buttons and the sidebar already use your choices.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><button type="button">Primary</button><button type="button" className="sec">Secondary</button><button type="button" className="danger">Delete</button><span className="adm-pill">Label</span></div>
          </div>
          <div className="adm-set-save"><button type="button" className="sec" onClick={() => { setP(ADM_DEFAULT); savePrefs(ADM_DEFAULT); }}>Reset to default</button></div>
        </div>
      </div>
    </section>
  );
}

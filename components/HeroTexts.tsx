"use client";
import { useState } from "react";
import { POS9, txtDefault, type Pos9, type Txt } from "@/lib/hero";

/** Extra text blocks for one hero slide: own words, font, size, colour and place (computer and phone). */
export default function HeroTexts({ list, onChange }: { list: Txt[]; onChange: (l: Txt[]) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const set = (id: string, p: Partial<Txt>) => onChange(list.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const mv = (i: number, d: number) => { const a = [...list], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="hc">
      <span className="hf-lbl">Extra text blocks <small>{list.length} of 8</small></span>
      {list.map((t, i) => {
        const o = open === t.id;
        return (
          <div key={t.id} className={"hc-card" + (t.on ? "" : " off")}>
            <div className="hc-h">
              <button type="button" className="hc-t" aria-expanded={o} onClick={() => setOpen(o ? null : t.id)}>{t.text || "New text"}<small>{POS9.find((p) => p[0] === t.pos)?.[1]}</small></button>
              <button type="button" className="sec sm" aria-label="Move up" disabled={i === 0} onClick={() => mv(i, -1)}>↑</button>
              <button type="button" className="sec sm" aria-label="Move down" disabled={i === list.length - 1} onClick={() => mv(i, 1)}>↓</button>
              <button type="button" className="sec sm" aria-label="Duplicate text" disabled={list.length >= 8} onClick={() => { const a = [...list]; a.splice(i + 1, 0, { ...t, id: txtDefault().id }); onChange(a); }}>⧉</button>
              <button type="button" className="sec sm" aria-label="Delete text" onClick={() => onChange(list.filter((x) => x.id !== t.id))}>✕</button>
            </div>
            {o && (
              <div className="hc-b">
                <label className="hf-switch"><input type="checkbox" checked={t.on} onChange={(e) => set(t.id, { on: e.target.checked })} /><b>{t.on ? "Shown" : "Hidden"}</b></label>
                <label><span className="hf-lbl">Words</span><textarea rows={2} maxLength={160} value={t.text} onChange={(e) => set(t.id, { text: e.target.value })} /></label>
                <div className="hc-grid">
                  <label><span className="hf-lbl">Font</span><select value={t.font} onChange={(e) => set(t.id, { font: e.target.value as Txt["font"] })}><option value="display">Website heading font</option><option value="body">Website body font</option><option value="serif">Classic serif</option><option value="script">Handwritten</option></select></label>
                  <label><span className="hf-lbl">Weight</span><select value={t.weight} onChange={(e) => set(t.id, { weight: e.target.value as Txt["weight"] })}><option value="400">Regular</option><option value="700">Bold</option><option value="800">Extra bold</option></select></label>
                  <label><span className="hf-lbl">Size {t.size}px</span><input type="range" min={12} max={90} value={t.size} onChange={(e) => set(t.id, { size: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Colour</span><span className="hc-col"><input type="color" value={t.color} onChange={(e) => set(t.id, { color: e.target.value })} aria-label="Text colour" /></span></label>
                  <label><span className="hf-lbl">Line height {t.lh}</span><input type="range" min={1} max={2} step={0.1} value={t.lh} onChange={(e) => set(t.id, { lh: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Letter spacing {t.ls}px</span><input type="range" min={0} max={6} step={0.5} value={t.ls} onChange={(e) => set(t.id, { ls: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Alignment</span><select value={t.align} onChange={(e) => set(t.id, { align: e.target.value as Txt["align"] })}><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option></select></label>
                  <label><span className="hf-lbl">Position (computer)</span><select value={t.pos} onChange={(e) => set(t.id, { pos: e.target.value as Pos9 })}>{POS9.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                  <label><span className="hf-lbl">Position (phone)</span><select value={t.mpos} onChange={(e) => set(t.id, { mpos: e.target.value as Txt["mpos"] })}><option value="same">Same as computer</option>{POS9.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                </div>
                <label className="hc-chk"><input type="checkbox" checked={t.hideM} onChange={(e) => set(t.id, { hideM: e.target.checked })} /> Hide on phones</label>
                <label className="hc-chk"><input type="checkbox" checked={t.hideD} onChange={(e) => set(t.id, { hideD: e.target.checked })} /> Hide on computers</label>
              </div>
            )}
          </div>
        );
      })}
      {list.length < 8 && <button type="button" className="sec" onClick={() => { const t = txtDefault(); onChange([...list, t]); setOpen(t.id); }}>＋ Add text</button>}
    </div>
  );
}

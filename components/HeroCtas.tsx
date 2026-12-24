"use client";
import { useState } from "react";
import { POS9, ctaDefault, type Cta, type Pos9 } from "@/lib/hero";
import { safeUrl } from "@/lib/sections";

const LINKS: [string, string][] = [["#shop", "Catalogue"], ["#offers", "Offers"], ["#aquarium", "Aquarium"], ["#reels", "Reels"], ["#order", "How to order"], ["#why", "About"], ["#contact", "Contact"], ["/offers", "Offers page"], ["/blog", "Blog"]];
const kindOf = (l: string) => (!l ? "none" : l.startsWith("wa:") ? "wa" : LINKS.some((x) => x[0] === l) ? "page" : l.startsWith("https://") ? "ext" : "path");
export const ctaProblems = (c: Cta) => [...(c.on && !c.label.trim() ? ["Write the button words."] : []), ...(c.link && !c.link.startsWith("wa:") && !safeUrl(c.link) ? ["Use a link starting with https://, / or #."] : [])];

/** Unlimited custom buttons for one hero slide: text, link, look, size, position and device. */
export default function HeroCtas({ list, onChange, title }: { list: Cta[]; onChange: (l: Cta[]) => void; title: string }) {
  const [open, setOpen] = useState<string | null>(list[0]?.id ?? null), [drag, setDrag] = useState<number | null>(null);
  const set = (id: string, p: Partial<Cta>) => onChange(list.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const mv = (i: number, d: number) => { const a = [...list], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="hc">
      <span className="hf-lbl">Buttons <small>{list.length} of 12</small></span>
      {list.map((c, i) => {
        const k = kindOf(c.link), probs = ctaProblems(c), o = open === c.id;
        return (
          <div key={c.id} className={"hc-card" + (c.on ? "" : " off") + (probs.length ? " bad" : "")} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag === null || drag === i) return; const a = [...list]; const [m] = a.splice(drag, 1); a.splice(i, 0, m); onChange(a); setDrag(null); }}>
            <div className="hc-h"><span className="hc-grip" aria-hidden="true">⋮⋮</span>
              <button type="button" className="hc-t" aria-expanded={o} onClick={() => setOpen(o ? null : c.id)}>{c.label || "New button"}<small>{c.on ? POS9.find((p) => p[0] === c.pos)?.[1] : "Hidden"}</small></button>
              <button type="button" className="sec sm" aria-label="Move up" disabled={i === 0} onClick={() => mv(i, -1)}>↑</button>
              <button type="button" className="sec sm" aria-label="Move down" disabled={i === list.length - 1} onClick={() => mv(i, 1)}>↓</button>
              <button type="button" className="sec sm" aria-label="Duplicate button" disabled={list.length >= 12} onClick={() => { const a = [...list]; a.splice(i + 1, 0, { ...c, id: ctaDefault().id }); onChange(a); }}>⧉</button>
              <button type="button" className="sec sm" aria-label="Delete button" onClick={() => onChange(list.filter((x) => x.id !== c.id))}>✕</button></div>
            {probs.map((p) => <small key={p} className="hf-err" role="alert">{p}</small>)}
            {o && (
              <div className="hc-b">
                <label className="hf-switch"><input type="checkbox" checked={c.on} onChange={(e) => set(c.id, { on: e.target.checked })} /><b>{c.on ? "Shown" : "Hidden"}</b></label>
                <label><span className="hf-lbl">Button words</span><input value={c.label} maxLength={30} onChange={(e) => set(c.id, { label: e.target.value })} /></label>
                <label><span className="hf-lbl">Goes to</span>
                  <select value={k} onChange={(e) => { const n = e.target.value; set(c.id, { link: n === "none" ? "" : n === "wa" ? "wa:" : n === "page" ? "#shop" : n === "ext" ? "https://" : "/" }); }}>
                    <option value="none">Nothing</option><option value="page">A part of this website</option><option value="wa">WhatsApp</option><option value="path">Another page on this site</option><option value="ext">Another website</option></select></label>
                {k === "page" && <label><span className="hf-lbl">Part</span><select value={c.link} onChange={(e) => set(c.id, { link: e.target.value })}>{LINKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
                {k === "wa" && <label><span className="hf-lbl">WhatsApp message <small>empty = “I am interested in {title || "this slide"}”</small></span><input value={c.link.slice(3)} maxLength={200} onChange={(e) => set(c.id, { link: "wa:" + e.target.value })} /></label>}
                {(k === "ext" || k === "path") && <label><span className="hf-lbl">Link</span><input value={c.link} maxLength={300} inputMode="url" onChange={(e) => set(c.id, { link: e.target.value.trim() })} placeholder="https://… or /offers" /></label>}
                {k !== "none" && k !== "page" && k !== "path" && <label className="hc-chk"><input type="checkbox" checked={c.newTab} onChange={(e) => set(c.id, { newTab: e.target.checked })} /> Open in a new tab</label>}
                <div className="hc-grid">
                  <label><span className="hf-lbl">Style</span><select value={c.style} onChange={(e) => set(c.id, { style: e.target.value as Cta["style"] })}><option value="filled">Filled</option><option value="outline">Outline</option><option value="text">Text only</option></select></label>
                  <label><span className="hf-lbl">Position</span><select value={c.pos} onChange={(e) => set(c.id, { pos: e.target.value as Pos9 })}>{POS9.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                  <label><span className="hf-lbl">Position (phone)</span><select value={c.mpos} onChange={(e) => set(c.id, { mpos: e.target.value as Cta["mpos"] })}><option value="same">Same as computer</option>{POS9.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                  <label><span className="hf-lbl">Button colour</span><span className="hc-col"><input type="color" value={c.bg || "#ffffff"} onChange={(e) => set(c.id, { bg: e.target.value })} aria-label="Button colour" />{c.bg && <button type="button" className="sec sm" onClick={() => set(c.id, { bg: "" })}>Reset</button>}</span></label>
                  <label><span className="hf-lbl">Text colour</span><span className="hc-col"><input type="color" value={c.fg || "#15121c"} onChange={(e) => set(c.id, { fg: e.target.value })} aria-label="Text colour" />{c.fg && <button type="button" className="sec sm" onClick={() => set(c.id, { fg: "" })}>Reset</button>}</span></label>
                  <label><span className="hf-lbl">Text size {c.size}px</span><input type="range" min={12} max={28} value={c.size} onChange={(e) => set(c.id, { size: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Weight</span><select value={c.weight} onChange={(e) => set(c.id, { weight: e.target.value as Cta["weight"] })}><option value="500">Regular</option><option value="700">Bold</option><option value="800">Extra bold</option></select></label>
                  <label><span className="hf-lbl">Height {c.h}px</span><input type="range" min={32} max={80} value={c.h} onChange={(e) => set(c.id, { h: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Side space {c.padX}px</span><input type="range" min={8} max={64} value={c.padX} onChange={(e) => set(c.id, { padX: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Corner round {c.radius}px</span><input type="range" min={0} max={40} value={c.radius} onChange={(e) => set(c.id, { radius: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Border {c.border}px</span><input type="range" min={0} max={6} value={c.border} onChange={(e) => set(c.id, { border: Number(e.target.value) })} /></label>
                  <label><span className="hf-lbl">Icon or emoji</span><input value={c.icon} maxLength={4} onChange={(e) => set(c.id, { icon: e.target.value })} placeholder="🐟" /></label>
                  <label className="hc-chk"><input type="checkbox" checked={c.iconRight} onChange={(e) => set(c.id, { iconRight: e.target.checked })} /> Icon on the right</label>
                </div>
                <label className="hc-chk"><input type="checkbox" checked={c.wide} onChange={(e) => set(c.id, { wide: e.target.checked })} /> Full width</label>
                <label className="hc-chk"><input type="checkbox" checked={c.shadow} onChange={(e) => set(c.id, { shadow: e.target.checked })} /> Shadow</label>
                <label className="hc-chk"><input type="checkbox" checked={c.hideM} onChange={(e) => set(c.id, { hideM: e.target.checked })} /> Hide on phones</label>
                <label className="hc-chk"><input type="checkbox" checked={c.hideD} onChange={(e) => set(c.id, { hideD: e.target.checked })} /> Hide on computers</label>
              </div>
            )}
          </div>
        );
      })}
      {list.length < 12 && <button type="button" className="sec" onClick={() => { const c = ctaDefault("New button", ""); onChange([...list, c]); setOpen(c.id); }}>＋ Add button</button>}
    </div>
  );
}

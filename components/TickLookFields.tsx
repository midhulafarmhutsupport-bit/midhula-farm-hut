"use client";
import { useState } from "react";
import { tickLookStyle, cleanTickLook, TICK_TEXT_GRADIENTS, type TickLook } from "@/lib/offerTypes";

const BARS = ["#0f2a3a", "#ffffff", "#e6007a", "#111111"];

/** Own text look of one offer in the moving bar: solid or gradient colour, angle, weight, italic, glow, shadow. */
export default function TickLookFields({ initial, sample }: { initial?: unknown; sample: string }) {
  const l = cleanTickLook(initial);
  const [on, setOn] = useState(!!l.color);
  const [c1, setC1] = useState(l.color || "#ffffff");
  const [grad, setGrad] = useState(!!l.color2);
  const [c2, setC2] = useState(l.color2 || "#ffd166");
  const [c3on, setC3on] = useState(!!l.color3);
  const [c3, setC3] = useState(l.color3 || "#ff4fa3");
  const [ang, setAng] = useState(l.angle);
  const [w, setW] = useState<string>(l.weight);
  const [it, setIt] = useState(l.italic);
  const [glow, setGlow] = useState(l.glow);
  const [sh, setSh] = useState(l.shadow);
  const [bar, setBar] = useState(BARS[0]);
  const look: TickLook = { color: c1, color2: grad ? c2 : "", color3: grad && c3on ? c3 : "", angle: ang, weight: w as TickLook["weight"], italic: it, glow, shadow: sh };
  const st = on ? tickLookStyle(look) : undefined;
  const pick = (g: (typeof TICK_TEXT_GRADIENTS)[number]) => { setC1(g.c[0]); setC2(g.c[1]); setGrad(true); setC3on(!!g.c[2]); if (g.c[2]) setC3(g.c[2]); setAng(g.angle); };
  const gcss = (g: (typeof TICK_TEXT_GRADIENTS)[number]) => `linear-gradient(90deg, ${g.c.filter(Boolean).join(", ")})`;
  return (
    <fieldset style={{ border: "1px solid #d8e3ea", borderRadius: 10, padding: 12, display: "grid", gap: 10 }}>
      <legend>Text look in the moving bar (this offer only)</legend>
      <label className="inl"><input type="checkbox" name="tk_on" checked={on} onChange={(e) => setOn(e.target.checked)} /> Use my own text colour for this offer (otherwise the bar&rsquo;s common colour)</label>
      {on && (
        <>
          <div style={{ display: "grid", gap: 6 }}>
            <strong style={{ fontSize: 13 }}>Famous gradients (tap one)</strong>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {TICK_TEXT_GRADIENTS.map((g) => (
                <button type="button" key={g.name} onClick={() => pick(g)} title={g.name} style={{ border: "1px solid #c9d6de", borderRadius: 999, padding: "4px 10px 4px 4px", background: "#fff", display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12 }}>
                  <i style={{ width: 28, height: 18, borderRadius: 999, background: gcss(g), display: "inline-block" }} />{g.name}
                </button>
              ))}
              <button type="button" onClick={() => setGrad(false)} style={{ border: "1px solid #c9d6de", borderRadius: 999, padding: "4px 10px", background: "#fff", cursor: "pointer", fontSize: 12 }}>Plain colour</button>
            </div>
          </div>
          <p style={{ margin: 0, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
            <label className="inl">{grad ? "Colour 1" : "Text colour"} <input type="color" name="tk_color" value={c1} onChange={(e) => setC1(e.target.value)} /></label>
            <label className="inl"><input type="checkbox" name="tk_grad" checked={grad} onChange={(e) => setGrad(e.target.checked)} /> Gradient text</label>
            {grad && <label className="inl">Colour 2 <input type="color" name="tk_color2" value={c2} onChange={(e) => setC2(e.target.value)} /></label>}
            {grad && <label className="inl"><input type="checkbox" name="tk_c3on" checked={c3on} onChange={(e) => setC3on(e.target.checked)} /> 3rd colour</label>}
            {grad && c3on && <input type="color" name="tk_color3" value={c3} onChange={(e) => setC3(e.target.value)} aria-label="Colour 3" />}
            {grad && <button type="button" onClick={() => { const a = c1; setC1(c2); setC2(a); }} style={{ cursor: "pointer" }}>⇄ Swap</button>}
          </p>
          {grad && (
            <label className="inl" style={{ display: "flex", gap: 10, alignItems: "center" }}>Direction
              <input type="range" name="tk_angle" min={0} max={360} step={15} value={ang} onChange={(e) => setAng(Number(e.target.value))} style={{ flex: "1 1 160px", maxWidth: 260 }} /> {ang}°
              <span className="adm-muted">(90° = left to right)</span>
            </label>
          )}
          <p style={{ margin: 0, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
            <label className="inl">Weight <select name="tk_weight" value={w} onChange={(e) => setW(e.target.value)}><option value="">Bar default</option><option value="500">Medium</option><option value="600">Semi-bold</option><option value="700">Bold</option><option value="800">Extra bold</option><option value="900">Black</option></select></label>
            <label className="inl"><input type="checkbox" name="tk_italic" checked={it} onChange={(e) => setIt(e.target.checked)} /> Italic</label>
            <label className="inl"><input type="checkbox" name="tk_glow" checked={glow} onChange={(e) => setGlow(e.target.checked)} /> Glow</label>
            <label className="inl"><input type="checkbox" name="tk_shadow" checked={sh} onChange={(e) => setSh(e.target.checked)} /> Soft shadow</label>
          </p>
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}>Preview on:
              {BARS.map((b) => <button type="button" key={b} onClick={() => setBar(b)} aria-label={"Bar colour " + b} style={{ width: 22, height: 22, borderRadius: 6, background: b, border: bar === b ? "2px solid #e6007a" : "1px solid #c9d6de", cursor: "pointer" }} />)}
            </div>
            <div style={{ background: bar, padding: "10px 14px", borderRadius: 8, fontSize: 15, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}><span style={st}>{sample || "Your offer words"}</span></div>
          </div>
          <small className="adm-muted">Pick a colour that is easy to read on your bar&rsquo;s background colour. Bright gradients look best on a dark bar.</small>
        </>
      )}
    </fieldset>
  );
}

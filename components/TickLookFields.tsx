"use client";
import { useState } from "react";
import { tickLookStyle, cleanTickLook } from "@/lib/offerTypes";

/** Own text look of one offer in the moving bar: colour, optional gradient, weight, italic. */
export default function TickLookFields({ initial, sample }: { initial?: unknown; sample: string }) {
  const l = cleanTickLook(initial);
  const [on, setOn] = useState(!!l.color);
  const [c1, setC1] = useState(l.color || "#ffffff");
  const [grad, setGrad] = useState(!!l.color2);
  const [c2, setC2] = useState(l.color2 || "#ffd166");
  const [w, setW] = useState<string>(l.weight);
  const [it, setIt] = useState(l.italic);
  const st = on ? tickLookStyle({ color: c1, color2: grad ? c2 : "", weight: w as "" | "600" | "800", italic: it }) : undefined;
  return (
    <fieldset style={{ border: "1px solid #d8e3ea", borderRadius: 10, padding: 12, display: "grid", gap: 8 }}>
      <legend>Text look in the moving bar (this offer only)</legend>
      <label className="inl"><input type="checkbox" name="tk_on" checked={on} onChange={(e) => setOn(e.target.checked)} /> Use my own text colour for this offer (otherwise the bar&rsquo;s common colour)</label>
      {on && (
        <>
          <p style={{ margin: 0, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
            <label className="inl">Text colour <input type="color" name="tk_color" value={c1} onChange={(e) => setC1(e.target.value)} /></label>
            <label className="inl"><input type="checkbox" name="tk_grad" checked={grad} onChange={(e) => setGrad(e.target.checked)} /> Gradient text</label>
            {grad && <label className="inl">2nd colour <input type="color" name="tk_color2" value={c2} onChange={(e) => setC2(e.target.value)} /></label>}
            <label className="inl">Weight <select name="tk_weight" value={w} onChange={(e) => setW(e.target.value)}><option value="">Bar default</option><option value="600">Semi-bold</option><option value="800">Extra bold</option></select></label>
            <label className="inl"><input type="checkbox" name="tk_italic" checked={it} onChange={(e) => setIt(e.target.checked)} /> Italic</label>
          </p>
          <div style={{ background: "#0f2a3a", padding: "8px 12px", borderRadius: 8 }}><span style={st}>{sample || "Your offer words"}</span></div>
          <small className="adm-muted">Pick a colour that is easy to read on the bar&rsquo;s background.</small>
        </>
      )}
    </fieldset>
  );
}

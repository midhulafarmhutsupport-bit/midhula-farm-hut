"use client";
import { useState } from "react";

const WORDS = ["Small", "Medium", "Big"];
/** Size of a fish or plant: any number of inches or cm (2, 2.5, 3.5…) or a word (Small, Medium, Big). Saved as one short text, e.g. "2.5 inch". */
export default function SizeField({ form, initial = "", label }: { form: string; initial?: string; label: string }) {
  const m = initial.trim().match(/^(\d+(?:\.\d+)?)\s*(inch|inches|in|cm)$/i);
  const [unit, setUnit] = useState<string>(m ? (m[2].toLowerCase() === "cm" ? "cm" : "inch") : WORDS.includes(initial) ? initial : initial ? "custom" : "inch");
  const [num, setNum] = useState(m ? m[1] : "");
  const [txt, setTxt] = useState(!m && !WORDS.includes(initial) ? initial : "");
  const value = unit === "inch" || unit === "cm" ? (num.trim() ? `${num.trim()} ${unit}` : "") : unit === "custom" ? txt.trim() : unit;
  return (
    <div className="size-f">
      <input type="hidden" form={form} name="pack_size" value={value} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {(unit === "inch" || unit === "cm") && <input type="number" min={0} max={200} step={0.5} inputMode="decimal" value={num} onChange={(e) => setNum(e.target.value.slice(0, 6))} placeholder="2.5" aria-label={`${label}: number`} style={{ width: 90 }} />}
        {unit === "custom" && <input value={txt} onChange={(e) => setTxt(e.target.value.slice(0, 40))} maxLength={40} placeholder="e.g. 2 to 3 inch" aria-label={`${label}: text`} />}
        <select value={unit} onChange={(e) => setUnit(e.target.value)} aria-label={`${label}: unit`}>
          <option value="inch">inch</option><option value="cm">cm</option>
          {WORDS.map((w) => <option key={w} value={w}>{w}</option>)}
          <option value="custom">Other words…</option>
        </select>
      </div>
    </div>
  );
}

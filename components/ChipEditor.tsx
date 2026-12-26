"use client";
import { useState } from "react";
import { chipParts } from "@/lib/offerTypes";
import ProductSuggest from "./ProductSuggest";

const UNITS = ["pc", "pair", "set", "pk"];
type Row = { name: string; n: string; unit: string };
const parse = (c: string): Row => {
  const { name, qty } = chipParts(c), m = qty.match(/^(\d+)\s*(.*)$/);
  return m ? { name, n: m[1], unit: m[2] } : { name, n: "", unit: qty };
};
const join = (r: Row) => { const q = [r.n.trim(), r.unit.trim()].filter(Boolean).join(" "); return r.name.trim().replace(/[|,\n]/g, " ") + (q ? "|" + q : ""); };

/** Product tags of an offer: the fish name and, under it, how many (2 pc, 1 pair, 1 set, 1 pk or any words). */
export default function ChipEditor({ initial, fish = [] }: { initial: string[]; fish?: { slug: string; name: string; label?: string; cat?: string; img?: string }[] }) {
  const [rows, setRows] = useState<Row[]>(initial.map(parse).slice(0, 6));
  const set = (i: number, k: keyof Row, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const items = fish.map((f) => ({ slug: f.slug, name: f.name, label: f.label ?? f.cat ?? "", img: f.img }));
  const value = rows.filter((r) => r.name.trim()).map(join).join("\n");
  return (
    <div className="chip-ed">
      <input type="hidden" name="chips_text" value={value} />
      <b>Fish shown on the offer, with how many</b>
      <small style={{ color: "var(--muted)" }}>Leave empty to use the fish chosen below. Pick a unit or type your own (for example &ldquo;pc&rdquo;, &ldquo;pair&rdquo;, &ldquo;set&rdquo;, &ldquo;pk&rdquo;, &ldquo;1 inch&rdquo;).</small>
      {rows.map((r, i) => (
        <div className="chip-row" key={i}>
          <ProductSuggest items={items} value={r.name} onChange={(v) => set(i, "name", v)} onPick={(s) => set(i, "name", s.name.slice(0, 30))} maxLength={30} placeholder="Type a fish name" ariaLabel="Fish name" />
          <input className="num" value={r.n} onChange={(e) => set(i, "n", e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" placeholder="2" aria-label="How many" />
          <input list="chip-units" value={r.unit} onChange={(e) => set(i, "unit", e.target.value)} maxLength={14} placeholder="pc" aria-label="Unit" />
          <button type="button" className="sec sm" aria-label={`Remove ${r.name || "tag"}`} onClick={() => setRows(rows.filter((_, j) => j !== i))}>&times;</button>
        </div>
      ))}
      <datalist id="chip-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
      {rows.length < 6 && <div><button type="button" className="sec sm" onClick={() => setRows([...rows, { name: "", n: "", unit: "pc" }])}>+ Add fish</button></div>}
    </div>
  );
}

"use client";
import { useState } from "react";
import { chipParts } from "@/lib/offerTypes";
import ProductSuggest from "./ProductSuggest";

const UNITS = ["pc", "pair", "set", "pk"];
const SIZES = ["Small", "Medium", "Big", "1 inch", "1.5 inch", "2 inch", "3 inch", "4 inch"];
type Row = { name: string; n: string; unit: string; size: string };
const parse = (c: string): Row => {
  const { name, qty: q0 } = chipParts(c), [qty, ...sz] = q0.split(" · "), size = sz.join(" · "), m = qty.match(/^(\d+)\s*(.*)$/);
  return m ? { name, n: m[1], unit: m[2], size } : { name, n: "", unit: qty, size };
};
const join = (r: Row) => { const q = [[r.n.trim(), r.unit.trim()].filter(Boolean).join(" "), r.size.trim().replace(/[|,\n·]/g, " ")].filter(Boolean).join(" · "); return r.name.trim().replace(/[|,\n]/g, " ") + (q ? "|" + q : ""); };

/** The fish of an offer in one list: name, how many (2 pc, 1 pair, 1 set, 1 pk) and an optional size (1 inch, small, medium, big). */
export default function ChipEditor({ initial, slugs = [], fish = [] }: { initial: string[]; slugs?: string[]; fish?: { slug: string; name: string; label?: string; cat?: string; img?: string }[] }) {
  const [rows, setRows] = useState<Row[]>(() => (initial.length ? initial.map(parse) : slugs.map((sl) => ({ name: fish.find((f) => f.slug === sl)?.name ?? "", n: "", unit: "", size: "" })).filter((r) => r.name)).slice(0, 6));
  const set = (i: number, k: keyof Row, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const items = fish.map((f) => ({ slug: f.slug, name: f.name, label: f.label ?? f.cat ?? "", img: f.img }));
  const used = rows.filter((r) => r.name.trim());
  const value = used.map(join).join("\n");
  const slugOf = (n: string) => fish.find((f) => f.name.trim().toLowerCase() === n.trim().toLowerCase())?.slug;
  const slugList = Array.from(new Set(used.map((r) => slugOf(r.name)).filter(Boolean))).join(",");
  return (
    <div className="chip-ed">
      <input type="hidden" name="chips_text" value={value} />
      <input type="hidden" name="product_slugs" value={slugList} />
      <b>Fish in this offer</b>
      <small style={{ color: "var(--muted)" }}>Search and pick each fish, then say how many and, if needed, the size. Number + unit (pc, pair, set, pk or your own words), size (1 inch, small, medium, big or your own words).</small>
      {rows.map((r, i) => (
        <div className="chip-row" key={i}>
          <ProductSuggest items={items} value={r.name} onChange={(v) => set(i, "name", v)} onPick={(s) => set(i, "name", s.name.slice(0, 30))} maxLength={30} placeholder="Type a fish name" ariaLabel="Fish name" />
          <input className="num" value={r.n} onChange={(e) => set(i, "n", e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" placeholder="2" aria-label="How many" />
          <input list="chip-units" value={r.unit} onChange={(e) => set(i, "unit", e.target.value)} maxLength={14} placeholder="pc" aria-label="Unit" />
          <input list="chip-sizes" value={r.size} onChange={(e) => set(i, "size", e.target.value)} maxLength={14} placeholder="Size (optional)" aria-label="Size" />
          <button type="button" className="sec sm" aria-label={`Remove ${r.name || "fish"}`} onClick={() => setRows(rows.filter((_, j) => j !== i))}>&times;</button>
        </div>
      ))}
      <datalist id="chip-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
      <datalist id="chip-sizes">{SIZES.map((u) => <option key={u} value={u} />)}</datalist>
      {rows.length < 6 && <div><button type="button" className="sec sm" onClick={() => setRows([...rows, { name: "", n: "", unit: "pc", size: "" }])}>+ Add fish</button></div>}
    </div>
  );
}

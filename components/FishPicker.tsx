"use client";
import { useState } from "react";
import ProductSuggest from "./ProductSuggest";

export type FishOpt = { slug: string; name: string; cat: string; label?: string; img?: string };
/** Search the catalogue and tick the fish that belong to an offer (up to 6). Visitors see them as chips on the offer and the WhatsApp message lists them. */
export default function FishPicker({ fish, initial }: { fish: FishOpt[]; initial?: string[] }) {
  const [sel, setSel] = useState<string[]>((initial ?? []).slice(0, 6)), [q, setQ] = useState("");
  const by = new Map(fish.map((f) => [f.slug, f]));
  const items = fish.map((f) => ({ slug: f.slug, name: f.name, label: f.label ?? f.cat, img: f.img }));
  return (
    <div>
      <input type="hidden" name="product_slugs" value={sel.join(",")} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {sel.map((s) => (
          <span key={s} className="adm-pill" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{by.get(s)?.name ?? s}
            <button type="button" className="sm" style={{ margin: 0, padding: "0 6px", background: "transparent", color: "inherit" }} aria-label={`Remove ${by.get(s)?.name ?? s}`} onClick={() => setSel(sel.filter((x) => x !== s))}>×</button></span>
        ))}
        {!sel.length && <small style={{ color: "var(--muted)" }}>No fish added yet.</small>}
      </div>
      {sel.length < 6 ? <ProductSuggest items={items} value={q} onChange={setQ} skip={sel} onPick={(f) => { setSel([...sel, f.slug]); setQ(""); }} placeholder="Search a fish, plant or food to add…" ariaLabel="Search the catalogue" inputType="search" /> : <small style={{ color: "var(--muted)" }}>6 is the maximum.</small>}
    </div>
  );
}

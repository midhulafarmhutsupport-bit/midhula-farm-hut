"use client";
import { useState } from "react";

export type FishOpt = { slug: string; name: string; cat: string };
/** Search the catalogue and tick the fish that belong to an offer (up to 6). Visitors see them as chips on the offer and the WhatsApp message lists them. */
export default function FishPicker({ fish, initial }: { fish: FishOpt[]; initial?: string[] }) {
  const [sel, setSel] = useState<string[]>((initial ?? []).slice(0, 6)), [q, setQ] = useState("");
  const by = new Map(fish.map((f) => [f.slug, f]));
  const term = q.trim().toLowerCase();
  const hits = term ? fish.filter((f) => !sel.includes(f.slug) && (f.name.toLowerCase().includes(term) || f.cat.toLowerCase().includes(term))).slice(0, 8) : [];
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
      {sel.length < 6 ? <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a fish, plant or food to add…" aria-label="Search the catalogue" style={{ width: "100%" }} /> : <small style={{ color: "var(--muted)" }}>6 is the maximum.</small>}
      {hits.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
          {hits.map((f) => <button key={f.slug} type="button" className="sec sm" onClick={() => { setSel([...sel, f.slug]); setQ(""); }}>+ {f.name}</button>)}
        </div>
      )}
      {term && !hits.length && <small style={{ color: "var(--muted)", display: "block", marginTop: 6 }}>Nothing found.</small>}
    </div>
  );
}

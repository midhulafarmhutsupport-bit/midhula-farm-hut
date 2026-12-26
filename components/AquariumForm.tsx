"use client";
import { useState, useTransition } from "react";
import { saveAquarium } from "@/app/admin/actions";
import type { Aquarium } from "@/lib/aquarium";

type Fish = { slug: string; name: string; cat: string };

/** Which fish the aquarium shows when the website opens, how many, and how fast they swim. */
export default function AquariumForm({ initial, fish, cats, shop = [] }: { initial: Aquarium; fish: Fish[]; cats: string[]; shop?: { key: string; label: string; items: { slug: string; name: string }[] }[] }) {
  const [a, setA] = useState<Aquarium>(initial), [msg, setMsg] = useState(""), [pending, start] = useTransition();
  const up = (p: Partial<Aquarium>) => { setA({ ...a, ...p }); setMsg(""); };
  const toggle = (s: string) => up({ fish: a.fish.includes(s) ? a.fish.filter((x) => x !== s) : a.fish.length < 12 ? [...a.fish, s] : a.fish });
  const save = () => start(async () => { try { const r = await saveAquarium(JSON.stringify(a)); setMsg(r.ok ? "Saved. The website has it within a minute." : r.error ?? "Could not save"); } catch { setMsg("Could not save. Please try again."); } });
  return (
    <div className="adm-card">
      <h2 style={{ marginTop: 0 }}>Aquarium on the home page</h2>
      <p className="adm-muted">Choose what visitors see when they open the website. Visitors can still pick any fish themselves.</p>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 200px" }}>Opening group
          <select value={a.cat} onChange={(e) => up({ cat: e.target.value })}><option value="">Automatic (Guppy)</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label style={{ flex: "1 1 200px" }}>Fish in the tank at once
          <select value={a.count} onChange={(e) => up({ count: Number(e.target.value) })}><option value={0}>Automatic</option><option value={4}>4 (calm)</option><option value={6}>6</option><option value={9}>9 (busy)</option></select></label>
        <label style={{ flex: "1 1 200px" }}>Swimming speed
          <select value={a.speed} onChange={(e) => up({ speed: e.target.value as Aquarium["speed"] })}><option value="slow">Slow and relaxed</option><option value="normal">Normal</option><option value="fast">Lively</option></select></label>
      </div>
      <b style={{ display: "block", marginTop: 14 }}>Mix of groups when the website opens</b>
      <p className="adm-muted" style={{ margin: "2px 0 8px" }}>Choose how many fish of each group to show together, for example 2 Guppy and 2 Platy. The tank opens with this mix. When a visitor picks a group, that group opens instead.</p>
      {a.mix.map((m, i) => (
        <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
          <select aria-label="Group" value={m.cat} onChange={(e) => up({ mix: a.mix.map((x, j) => (j === i ? { ...x, cat: e.target.value } : x)) })}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
          <select aria-label="How many" value={m.n} onChange={(e) => up({ mix: a.mix.map((x, j) => (j === i ? { ...x, n: Number(e.target.value) } : x)) })}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} fish</option>)}</select>
          <button type="button" className="sec sm" aria-label={`Remove ${m.cat}`} onClick={() => up({ mix: a.mix.filter((_, j) => j !== i) })}>&times;</button>
        </div>
      ))}
      {a.mix.length < 8 && cats.length > 0 && <button type="button" className="sec sm" onClick={() => up({ mix: [...a.mix, { cat: cats.find((c) => !a.mix.some((x) => x.cat === c)) ?? cats[0], n: 2 }] })}>+ Add a group</button>}
      <b style={{ display: "block", marginTop: 14 }}>Featured fish (shown first, up to 12)</b>
      <p className="adm-muted" style={{ margin: "2px 0 8px" }}>{a.fish.length ? `${a.fish.length} chosen. The first one opens on its own; the rest lead the whole tank.` : "None chosen: the most popular fish lead."}</p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxHeight: 220, overflow: "auto" }}>
        {fish.map((f) => <button type="button" key={f.slug} className={a.fish.includes(f.slug) ? "" : "sec"} aria-pressed={a.fish.includes(f.slug)} onClick={() => toggle(f.slug)}>{a.fish.includes(f.slug) ? "✓ " : ""}{f.name}</button>)}
      </div>
      {shop.length > 0 && <>
        <b style={{ display: "block", marginTop: 14 }}>Pictures in &ldquo;Shop by type&rdquo;</b>
        <p className="adm-muted" style={{ margin: "2px 0 8px" }}>Choose which product&rsquo;s photo each type card shows. Automatic keeps the standard picture.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 8 }}>
          {shop.map((c) => (
            <label key={c.key}>{c.label}
              <select value={a.catPics[c.key] ?? ""} onChange={(e) => { const m = { ...a.catPics }; if (e.target.value) m[c.key] = e.target.value; else delete m[c.key]; up({ catPics: m }); }}>
                <option value="">Automatic</option>{c.items.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}
              </select></label>
          ))}
        </div>
      </>}
      <p><button type="button" disabled={pending} onClick={save}>Save aquarium</button>{" "}
        <button type="button" className="sec" onClick={() => { setA({ cat: "", fish: [], mix: [], count: 0, catPics: {}, speed: "normal" }); setMsg("Back to automatic. Press Save."); }}>Reset</button>{" "}
        <small role="status" className="adm-muted">{msg}</small></p>
    </div>
  );
}

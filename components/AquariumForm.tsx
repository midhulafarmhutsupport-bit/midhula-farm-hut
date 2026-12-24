"use client";
import { useState, useTransition } from "react";
import { saveAquarium } from "@/app/admin/actions";
import type { Aquarium } from "@/lib/aquarium";

type Fish = { slug: string; name: string; cat: string };

/** Which fish the aquarium shows when the website opens, how many, and how fast they swim. */
export default function AquariumForm({ initial, fish, cats }: { initial: Aquarium; fish: Fish[]; cats: string[] }) {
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
      <b style={{ display: "block", marginTop: 14 }}>Featured fish (shown first, up to 12)</b>
      <p className="adm-muted" style={{ margin: "2px 0 8px" }}>{a.fish.length ? `${a.fish.length} chosen. The first one opens on its own; the rest lead the whole tank.` : "None chosen: the most popular fish lead."}</p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxHeight: 220, overflow: "auto" }}>
        {fish.map((f) => <button type="button" key={f.slug} className={a.fish.includes(f.slug) ? "" : "sec"} aria-pressed={a.fish.includes(f.slug)} onClick={() => toggle(f.slug)}>{a.fish.includes(f.slug) ? "✓ " : ""}{f.name}</button>)}
      </div>
      <p><button type="button" disabled={pending} onClick={save}>Save aquarium</button>{" "}
        <button type="button" className="sec" onClick={() => { setA({ cat: "", fish: [], count: 0, speed: "normal" }); setMsg("Back to automatic. Press Save."); }}>Reset</button>{" "}
        <small role="status" className="adm-muted">{msg}</small></p>
    </div>
  );
}

"use client";
import { useState, useTransition } from "react";
import { saveLiveStyle } from "@/app/admin/actions";
import type { LiveStyle } from "@/lib/liveStyle";
import LiveBadge from "./LiveBadge";

/** The "Live now" badge: on or off, text, colour, animation (pulse, glow, static) and where it appears. */
export default function LiveStyleForm({ initial }: { initial: LiveStyle }) {
  const [s, setS] = useState(initial), [msg, setMsg] = useState(""), [pending, start] = useTransition();
  const set = <K extends keyof LiveStyle>(k: K, v: LiveStyle[K]) => { setS((p) => ({ ...p, [k]: v })); setMsg(""); };
  const save = () => start(async () => { try { const r = await saveLiveStyle(s); setMsg(r.ok ? "Saved. It is live on the website." : r.error ?? "Could not save"); } catch { setMsg("Could not save. Please reload and sign in again."); } });
  return (
    <div className="adm-card">
      <p>Preview: <LiveBadge look={{ ...s, on: true }} /></p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
        <label>Text<input value={s.text} maxLength={20} onChange={(e) => set("text", e.target.value)} /></label>
        <label>Colour<input type="color" value={s.color} onChange={(e) => set("color", e.target.value)} style={{ padding: 2, height: 38, width: "100%" }} /></label>
        <label>Animation<select value={s.anim} onChange={(e) => set("anim", e.target.value as LiveStyle["anim"])}><option value="pulse">Gentle pulse</option><option value="glow">Soft glow</option><option value="static">Static (no animation)</option></select></label>
        <label>Offers shown on a phone<input type="number" min={1} max={30} value={s.maxM} onChange={(e) => set("maxM", Number(e.target.value) as never)} /></label>
        <label>Offers shown on a laptop<input type="number" min={1} max={30} value={s.maxD} onChange={(e) => set("maxD", Number(e.target.value) as never)} /></label>
        <label>Shown in<select value={s.where} onChange={(e) => set("where", e.target.value as LiveStyle["where"])}><option value="offers">Offers section</option><option value="bar">Moving bar</option><option value="both">Both</option></select></label>
      </div>
      <p className="adm-muted" style={{ margin: 0 }}>When you have more offers than these numbers, the rest are kept behind the &ldquo;View all offers&rdquo; button.</p>
      <p><label className="inl"><input type="checkbox" checked={s.on} onChange={(e) => set("on", e.target.checked)} /> Show the Live badge</label></p>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <small role="status" style={{ color: "var(--muted)" }}>{msg}</small>
      </div>
    </div>
  );
}

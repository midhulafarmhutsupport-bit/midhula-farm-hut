"use client";
import { useState, useTransition } from "react";
import { saveTickerStyle } from "@/app/admin/actions";
import { TICKER_DEFAULT, TICKER_FONTS, TICKER_PRESETS, type TickerStyle } from "@/lib/tickerStyle";
import Ticker from "./Ticker";

const SAMPLE = [{ text: "Combo offer: 6 cichlid babies only ₹499", href: "#" }, { text: "New guppies arrived. Ask for today's price", href: "#" }];
/** Look of the moving bar: direction, speed, font, colours, border and blinking, with a live preview. Saved without reloading the page. */
export default function TickerStyleForm({ initial }: { initial: TickerStyle }) {
  const [s, setS] = useState<TickerStyle>(initial), [msg, setMsg] = useState(""), [pending, start] = useTransition();
  const set = <K extends keyof TickerStyle>(k: K, v: TickerStyle[K]) => { setS((p) => ({ ...p, [k]: v })); setMsg(""); };
  const save = () => start(async () => { try { const r = await saveTickerStyle(s); setMsg(r.ok ? "Saved. It is live on the website." : r.error ?? "Could not save"); } catch { setMsg("Could not save. Please reload and sign in again."); } });
  const sel = <K extends keyof TickerStyle>(k: K, label: string, opts: [string, string][]) => (
    <label>{label}<select value={String(s[k])} onChange={(e) => set(k, (typeof s[k] === "number" ? Number(e.target.value) : e.target.value) as TickerStyle[K])}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  );
  const col = (k: "text" | "bg1" | "bg2" | "border", label: string) => <label>{label}<input type="color" value={s[k]} onChange={(e) => set(k, e.target.value)} style={{ padding: 2, height: 38, width: "100%" }} /></label>;
  return (
    <div className="adm-card">
      <Ticker items={SAMPLE} look={s} preview />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "12px 0" }}>
        <small style={{ color: "var(--muted)", alignSelf: "center" }}>Quick looks:</small>
        {TICKER_PRESETS.map((p) => <button key={p.name} type="button" className="sec sm" onClick={() => { setS({ ...TICKER_DEFAULT, ...s, ...p.s }); setMsg(""); }}>{p.name}</button>)}
      </div>
      <div className="adm-tkgrid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
        {sel("mode", "Mode", [["scroll", "Scrolling"], ["static", "Static (no movement)"]])}
        {sel("align", "Text alignment (static)", [["center", "Centre"], ["left", "Left"]])}
        {sel("dir", "Moves", [["ltr", "Left to right"], ["rtl", "Right to left"]])}
        {sel("speed", "Speed", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]])}
        {sel("font", "Font", Object.entries(TICKER_FONTS).map(([k, v]) => [k, v.label] as [string, string]))}
        {sel("size", "Size", [["s", "Small"], ["m", "Medium"], ["l", "Large"]])}
        {sel("weight", "Boldness", [["500", "Normal"], ["700", "Bold"], ["800", "Extra bold"]])}
        {sel("blink", "Blinking", [["none", "None"], ["soft", "Soft fade"], ["flash", "Flash"], ["glow", "Glow"]])}
        {sel("icon", "Little icon", [["star", "Star"], ["dot", "Dot"], ["fish", "Fish"], ["none", "None"]])}
        {col("text", "Text colour")}{col("bg1", "Background (left)")}{col("bg2", "Background (right)")}{col("border", "Border colour")}
        {sel("borderW", "Border thickness", [["0", "No border"], ["1", "Thin"], ["2", "Medium"], ["3", "Thick"]])}
        {sel("borderStyle", "Border style", [["solid", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"], ["double", "Double"], ["glow", "Glowing"]])}
      </div>
      <p style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <label className="inl"><input type="checkbox" checked={s.pauseHover} onChange={(e) => set("pauseHover", e.target.checked)} /> Pause on hover</label>
        <label className="inl"><input type="checkbox" checked={s.onMobile} onChange={(e) => set("onMobile", e.target.checked)} /> Show on phones</label>
        <label className="inl"><input type="checkbox" checked={s.onDesktop} onChange={(e) => set("onDesktop", e.target.checked)} /> Show on computers</label>
      </p>
      <p><label className="inl"><input type="checkbox" checked={s.upper} onChange={(e) => set("upper", e.target.checked)} /> CAPITAL LETTERS</label></p>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save bar style"}</button>
        <button type="button" className="sec" onClick={() => { setS(TICKER_DEFAULT); setMsg(""); }}>Reset</button>
        <small role="status" style={{ color: "var(--muted)" }}>{msg}</small>
      </div>
    </div>
  );
}

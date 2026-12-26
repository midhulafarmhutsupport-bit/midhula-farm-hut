"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { saveTickerStyle } from "@/app/admin/actions";
import { TICKER_DEFAULT, TICKER_FONTS, TICKER_PRESETS, TICKER_GRADIENTS, TEXT_COLOURS, contrast, normHex, cleanTicker, tickerMsgItems, type TickerStyle } from "@/lib/tickerStyle";
import Ticker from "./Ticker";

const SAMPLE = [{ text: "Combo offer: 6 cichlid babies only ₹499", href: "#" }, { text: "New guppies arrived. Ask for today's price", href: "#" }];

/** Moving bar settings in six groups with a big live preview (phone and computer), several messages, dates, pages and an unsaved-changes warning. */
export default function TickerStyleForm({ initial, announcement, embedded }: { initial: TickerStyle; announcement: string; embedded?: (t: TickerStyle) => void }) {
  const [saved, setSaved] = useState<TickerStyle>(initial), [s, setS] = useState<TickerStyle>(initial), [msg, setMsg] = useState(""), [view, setView] = useState<"d" | "m">("d"), [pending, start] = useTransition();
  const dirty = useMemo(() => JSON.stringify(s) !== JSON.stringify(saved), [s, saved]);
  const set = <K extends keyof TickerStyle>(k: K, v: TickerStyle[K]) => { setS((p) => ({ ...p, [k]: v })); setMsg(""); };
  const [hexIn, setHexIn] = useState(initial.text);
  useEffect(() => { embedded?.(s); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  const ratio = Math.min(contrast(s.text, s.bg1), contrast(s.text, s.bg2));
  const dateBad = !!s.start && !!s.end && s.end < s.start;
  const save = () => start(async () => {
    if (dateBad) { setMsg("The end date is before the start date."); return; }
    try { const r = await saveTickerStyle(s); if (r.ok) { setSaved(cleanTicker(s)); setS(cleanTicker(s)); setMsg("Saved. The website shows it within a minute."); } else setMsg(r.error ?? "Could not save"); } catch { setMsg("Could not save. Please reload and sign in again."); }
  });
  const sel = <K extends keyof TickerStyle>(k: K, label: string, opts: [string, string][]) => (
    <label>{label}<select value={String(s[k])} onChange={(e) => set(k, (typeof s[k] === "number" ? Number(e.target.value) : e.target.value) as TickerStyle[K])}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  );
  const col = (k: "text" | "bg1" | "bg2" | "border", label: string) => <label>{label}<input type="color" value={s[k]} onChange={(e) => set(k, e.target.value)} style={{ padding: 2, height: 40, width: "100%" }} /></label>;
  const msgs = s.msgs, setMsgs = (m: TickerStyle["msgs"]) => set("msgs", m);
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= msgs.length) return; const m = [...msgs]; [m[i], m[j]] = [m[j], m[i]]; setMsgs(m); };
  const items = [...(announcement ? [{ text: announcement, href: "#" }] : []), ...tickerMsgItems(msgs, "#")];
  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 } as const;
  return (
    <div className={embedded ? "" : "adm-card"}>
      <div hidden={!!embedded} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        <b>Live preview</b>
        <span className="tk-seg" role="group" aria-label="Preview size">
          <button type="button" className={view === "d" ? "" : "sec"} aria-pressed={view === "d"} onClick={() => setView("d")}>Computer</button>
          <button type="button" className={view === "m" ? "" : "sec"} aria-pressed={view === "m"} onClick={() => setView("m")}>Phone</button>
        </span>
        {dirty && <span className="tk-dirty" role="status">● Unsaved changes</span>}
      </div>
      <div hidden={!!embedded} className={"tkp" + (view === "m" ? " m" : "")}><Ticker items={items.length ? items : SAMPLE} look={s} preview /></div>
      {view === "m" && !s.onMobile && <small className="adm-muted">The bar is switched off on phones, so visitors on phones will not see it.</small>}
      {view === "d" && !s.onDesktop && <small className="adm-muted">The bar is switched off on computers.</small>}

      <details className="tk-sec" open>
        <summary>1. Announcement content</summary>
        <p className="adm-muted" style={{ margin: "0 0 6px" }}>{announcement ? <>First message (from Settings → Announcement): <b>{announcement}</b>. </> : "No Settings announcement is set. "}Offers and updates marked for the bar run after your messages.</p>
        {msgs.map((m, i) => (
          <div className="tk-msg" key={i}>
            <input value={m.text} maxLength={200} placeholder="Message, for example Free delivery in Thrissur" aria-label={`Message ${i + 1}`} onChange={(e) => setMsgs(msgs.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
            <input value={m.href} maxLength={300} placeholder="Link (optional): /offers or https://…" aria-label={`Link ${i + 1}`} onChange={(e) => setMsgs(msgs.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} />
            <span className="tk-more">
              <input value={m.icon} maxLength={4} placeholder="🐟" aria-label={`Emoji ${i + 1}`} style={{ width: 64 }} onChange={(e) => setMsgs(msgs.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))} />
              <label className="inl"><input type="checkbox" checked={m.tab} onChange={(e) => setMsgs(msgs.map((x, j) => (j === i ? { ...x, tab: e.target.checked } : x)))} /> New tab</label>
              <label className="inl"><input type="checkbox" checked={m.on} onChange={(e) => setMsgs(msgs.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} /> Shown</label>
              <button type="button" className="sec sm" onClick={() => setMsgs([...msgs.slice(0, i + 1), { ...m }, ...msgs.slice(i + 1)].slice(0, 8))} disabled={msgs.length >= 8} aria-label="Duplicate message">⧉</button>
            </span>
            <span className="tk-ops">
              <button type="button" className="sec sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button type="button" className="sec sm" onClick={() => move(i, 1)} disabled={i === msgs.length - 1} aria-label="Move down">↓</button>
              <button type="button" className="sec sm" onClick={() => setMsgs(msgs.filter((_, j) => j !== i))} aria-label="Remove message">✕</button>
            </span>
          </div>
        ))}
        <button type="button" className="sec" disabled={msgs.length >= 8} onClick={() => setMsgs([...msgs, { text: "", href: "", icon: "", tab: false, on: true }])}>+ Add message</button>
        <small className="adm-muted"> {msgs.length}/8. A message without a link opens WhatsApp. Empty messages are ignored.</small>
      </details>

      <details className="tk-sec" open>
        <summary>2. Animation and movement</summary>
        <div className="adm-tkgrid" style={grid}>
          {sel("mode", "Mode", [["scroll", "Scrolling"], ["rotate", "Rotating (one at a time)"], ["static", "Static (no movement)"]])}
          {sel("align", "Text alignment (static)", [["center", "Centre"], ["left", "Left"], ["right", "Right"]])}
          {s.mode === "rotate" && sel("rotateSecs", "Seconds per message", [2, 3, 4, 5, 6, 8, 10, 15].map((n) => [String(n), `${n} seconds`] as [string, string]))}
          {sel("dir", "Moves", [["ltr", "Left to right"], ["rtl", "Right to left"]])}
          {sel("speed", "Speed", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]])}
          {sel("blink", "Blinking", [["none", "None"], ["soft", "Soft fade"], ["flash", "Flash"], ["glow", "Glow"]])}
        </div>
        <p><label className="inl"><input type="checkbox" checked={s.pauseHover} onChange={(e) => set("pauseHover", e.target.checked)} /> Pause on hover</label></p>
      </details>

      <details className="tk-sec">
        <summary>3. Typography</summary>
        <div className="adm-tkgrid" style={grid}>
          {sel("font", "Font", Object.entries(TICKER_FONTS).map(([k, v]) => [k, v.label] as [string, string]))}
          {sel("size", "Size", [["s", "Small"], ["m", "Medium"], ["l", "Large"]])}
          {sel("weight", "Boldness", [["500", "Normal"], ["700", "Bold"], ["800", "Extra bold"]])}
          <label>Letter spacing {s.letter}px<input type="range" min={0} max={3} step={0.5} value={s.letter} onChange={(e) => set("letter", Number(e.target.value))} /></label>
          <label>Line height {s.lh}<input type="range" min={1} max={2} step={0.1} value={s.lh} onChange={(e) => set("lh", Number(e.target.value))} /></label>
          {sel("icon", "Little icon", [["star", "Star"], ["fish", "Fish"], ["none", "None"]])}
        </div>
        <p><label className="inl"><input type="checkbox" checked={s.upper} onChange={(e) => set("upper", e.target.checked)} /> CAPITAL LETTERS</label></p>
      </details>

      <details className="tk-sec">
        <summary>4. Colours and borders</summary>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 12px" }}>
          <small className="adm-muted" style={{ alignSelf: "center" }}>Quick looks:</small>
          {TICKER_PRESETS.map((p) => <button key={p.name} type="button" className="sec sm" onClick={() => { setS({ ...s, ...p.s }); if (p.s.text) setHexIn(p.s.text); setMsg(""); }}>{p.name}</button>)}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 12px" }}>
          <small className="adm-muted" style={{ alignSelf: "center" }}>Famous gradients:</small>
          {TICKER_GRADIENTS.map((p) => <button key={p.name} type="button" className="sec sm" style={{ background: `linear-gradient(90deg, ${p.s.bg1}, ${p.s.bgMid ? p.s.bgMid + ", " : ""}${p.s.bg2})`, color: p.s.text, border: "2px solid transparent", borderImage: `linear-gradient(90deg, ${p.s.border}, ${p.s.border2}) 1`, borderRadius: 0 }} onClick={() => { setS({ ...s, ...p.s, borderW: s.borderW || 2, borderStyle: "solid", blink: "none" }); if (p.s.text) setHexIn(p.s.text); setMsg(""); }}>{p.name}</button>)}
        </div>
        <fieldset className="tk-text" style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
          <legend style={{ fontWeight: 700, marginBottom: 6 }}>Text colour <span className="tk-hex">{s.text.toUpperCase()}</span></legend>
          <div className="tk-sw" role="radiogroup" aria-label="Text colour presets">
            {TEXT_COLOURS.map((c) => (
              <button type="button" key={c.hex} role="radio" aria-checked={s.text === c.hex} className={"tk-swb" + (s.text === c.hex ? " on" : "")} onClick={() => { set("text", c.hex); setHexIn(c.hex); }} title={`${c.name} ${c.hex.toUpperCase()}`}>
                <i style={{ background: c.hex }} /><span>{c.name}</span>
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>Custom colour<input type="color" value={s.text} onChange={(e) => { set("text", e.target.value); setHexIn(e.target.value); }} style={{ padding: 2, height: 40, width: 56 }} /></label>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>HEX
              <input value={hexIn} maxLength={7} spellCheck={false} aria-invalid={!!hexIn && !normHex(hexIn)} onChange={(e) => { setHexIn(e.target.value); const h = normHex(e.target.value); if (h) set("text", h); }} onBlur={() => setHexIn(s.text)} style={{ width: 110, fontFamily: "ui-monospace, monospace" }} placeholder="#FFFFFF" /></label>
            {hexIn && !normHex(hexIn) && <small className="tk-warn" role="alert">Enter a colour like #FFD75E</small>}
          </div>
          <p className={"tk-contrast " + (ratio >= 4.5 ? "ok" : ratio >= 3 ? "warn" : "bad")} role="status">
            {ratio >= 7 ? "Easy to read" : ratio >= 4.5 ? "Readable" : ratio >= 3 ? "Hard to read" : "Very hard to read"} · contrast {ratio.toFixed(1)}:1
            {ratio < 4.5 && <> <button type="button" className="sec sm" onClick={() => { const h = contrast("#ffffff", s.bg1) + contrast("#ffffff", s.bg2) >= contrast("#0b0f14", s.bg1) + contrast("#0b0f14", s.bg2) ? "#ffffff" : "#0b0f14"; set("text", h); setHexIn(h); }}>Use a readable colour</button></>}
          </p>
        </fieldset>
        <div className="adm-tkgrid" style={grid}>
          {col("bg1", "Background (left)")}{s.bgMid ? <label>Background (middle)<span style={{ display: "flex", gap: 6 }}><input type="color" value={s.bgMid} onChange={(e) => set("bgMid", e.target.value)} style={{ padding: 2, height: 40, flex: 1 }} /><button type="button" className="sec sm" onClick={() => set("bgMid", "")}>&times;</button></span></label> : <label>Background (middle)<button type="button" className="sec" style={{ height: 40 }} onClick={() => set("bgMid", s.bg1)}>+ Add a middle colour</button></label>}{col("bg2", "Background (right)")}{col("border", "Border colour")}{s.border2 ? <label>Border colour 2 (gradient)<span style={{ display: "flex", gap: 6 }}><input type="color" value={s.border2} onChange={(e) => set("border2", e.target.value)} style={{ padding: 2, height: 40, flex: 1 }} /><button type="button" className="sec sm" onClick={() => set("border2", "")}>&times;</button></span></label> : <label>Border gradient<button type="button" className="sec" style={{ height: 40 }} onClick={() => set("border2", s.border)}>+ Add 2nd border colour</button></label>}
          {sel("borderW", "Border thickness", [["0", "No border"], ["1", "Thin"], ["2", "Medium"], ["3", "Thick"]])}
          {sel("borderStyle", "Border style", [["solid", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"], ["double", "Double"], ["glow", "Glowing"]])}
        </div>
      </details>

      <details className="tk-sec">
        <summary>5. Display settings</summary>
        <div className="adm-tkgrid" style={grid}>{sel("pages", "Where it shows", [["home", "Home page only"], ["home-offers", "Home page and Live Offers page"]])}
          <label>Bar height {s.barH ? s.barH + "px" : "automatic"}<input type="range" min={0} max={80} step={4} value={s.barH} onChange={(e) => { const v = Number(e.target.value); set("barH", v === 0 ? 0 : Math.max(28, v)); }} /></label>
          <label>Side padding {s.pad ? s.pad + "px" : "automatic"}<input type="range" min={0} max={40} step={4} value={s.pad} onChange={(e) => set("pad", Number(e.target.value))} /></label></div>
        <p><label className="inl"><input type="checkbox" checked={s.sticky} onChange={(e) => set("sticky", e.target.checked)} /> Stay at the top while scrolling (untick = scrolls away with the page)</label></p>
        <p style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <label className="inl"><input type="checkbox" checked={s.onMobile} onChange={(e) => set("onMobile", e.target.checked)} /> Show on phones</label>
          <label className="inl"><input type="checkbox" checked={s.onDesktop} onChange={(e) => set("onDesktop", e.target.checked)} /> Show on computers</label>
        </p>
        <small className="adm-muted">The whole bar can also be switched off in Settings → Website sections.</small>
      </details>

      <details className="tk-sec" open={!!(s.start || s.end)}>
        <summary>6. Scheduling</summary>
        <p className="adm-muted" style={{ margin: "0 0 8px" }}>Optional. The bar shows only from the start date to the end date (both days included, India time). Leave both empty to show it always.</p>
        <div className="adm-tkgrid" style={grid}>
          <label>Start date<input type="date" value={s.start} onChange={(e) => set("start", e.target.value)} /></label>
          <label>End date<input type="date" value={s.end} min={s.start || undefined} onChange={(e) => set("end", e.target.value)} /></label>
        </div>
        {dateBad && <p role="alert" style={{ color: "#ff7a7a" }}>The end date is before the start date.</p>}
        <button type="button" className="sec sm" onClick={() => { set("start", ""); set("end", ""); }}>Clear dates</button>
      </details>

      <div className="tk-bar" hidden={!!embedded}>
        <button type="button" onClick={save} disabled={pending || !dirty}>{pending ? "Saving…" : "Save bar style"}</button>
        <button type="button" className="sec" disabled={!dirty} onClick={() => { setS(saved); setHexIn(saved.text); setMsg("Changes undone."); }}>Undo changes</button>
        <button type="button" className="sec" onClick={() => { setS({ ...TICKER_DEFAULT, msgs: s.msgs, start: s.start, end: s.end, pages: s.pages }); setHexIn(TICKER_DEFAULT.text); setMsg("Look reset to the original. Press Save to keep it."); }}>Reset look</button>
        <small role="status" className="adm-muted">{msg}</small>
      </div>
    </div>
  );
}

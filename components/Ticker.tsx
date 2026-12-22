"use client";
import { useEffect, useState } from "react";
import LiveBadge from "./LiveBadge";
import type { LiveStyle } from "@/lib/liveStyle";
import { TICKER_DEFAULT, TICKER_FONTS, type TickerStyle } from "@/lib/tickerStyle";

export type TickItem = { text: string; href: string; external?: boolean };
const SPEED = { slow: 0.46, normal: 0.3, fast: 0.17 } as const;
const SIZE = { s: 13, m: 14.5, l: 17 } as const;
const ICON = {
  star: <path d="M12 2l2.2 6.3L20.5 10l-5 3.9 1.8 6.6L12 16.8 6.7 20.5l1.8-6.6-5-3.9 6.3-1.7z" fill="currentColor" />,
  dot: <circle cx="12" cy="12" r="5" fill="currentColor" />,
  fish: <path d="M2 12c3-5 8-6 12-3l5-3-1.5 6L19 18l-5-3c-4 3-9 2-12-3zm13-1.4a1 1 0 1 0 0 .01z" fill="currentColor" />,
};

/** The moving news bar at the very top: offers and notices. Looks come from the admin (Offers → Moving bar style). Pauses on hover and with a button, and stands still for people who prefer less motion. */
export default function Ticker({ items, look = TICKER_DEFAULT, preview = false, live }: { items: TickItem[]; look?: TickerStyle; preview?: boolean; live?: LiveStyle | null }) {
  const [paused, setPaused] = useState(false), [closed, setClosed] = useState(false);
  useEffect(() => { if (preview) return; try { if (sessionStorage.getItem("mfh-tk-closed") === "1") setClosed(true); } catch {} }, [preview]);
  if (!items.length || closed) return null;
  const secs = Math.max(14, Math.round(items.reduce((n, i) => n + i.text.length, 0) * SPEED[look.speed]));
  const row = (hidden: boolean) => (
    <ul className="tk-list" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <li key={i}>
          {look.icon !== "none" && <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">{ICON[look.icon]}</svg>}
          <a href={preview ? undefined : it.href} onClick={preview ? (e) => e.preventDefault() : undefined} tabIndex={hidden || preview ? -1 : undefined} {...(it.external && !preview ? { target: "_blank", rel: "noreferrer" } : {})}>{it.text}</a>
        </li>
      ))}
    </ul>
  );
  const bw = look.borderStyle === "glow" ? 1 : look.borderW;
  const style = {
    "--tk-text": look.text, "--tk-border": look.border, color: look.text,
    background: `linear-gradient(90deg, ${look.bg1}, ${look.bg2})`,
    borderBottom: bw ? `${look.borderStyle === "double" ? Math.max(3, bw) : bw}px ${look.borderStyle === "glow" ? "solid" : look.borderStyle} ${look.border}` : "none",
    fontFamily: TICKER_FONTS[look.font].css, fontSize: SIZE[look.size], fontWeight: Number(look.weight), textTransform: look.upper ? "uppercase" : "none",
    boxShadow: look.borderStyle === "glow" ? `0 0 14px -2px ${look.border}, 0 6px 18px -10px ${look.border}` : undefined,
  } as React.CSSProperties;
  return (
    <div className={`ticker dir-${look.dir} blink-${look.blink}` + (paused ? " paused" : "") + (look.pauseHover ? "" : " nohover") + (look.mode === "static" ? " is-static" : "") + (!preview && !look.onMobile ? " hide-m" : "") + (!preview && !look.onDesktop ? " hide-d" : "") + (preview ? " preview" : "")} style={style} role="region" aria-label="Offers and news">
      {live && <LiveBadge look={live} />}
      <div className="tk-view">
        {look.mode === "static" ? <div className={"tk-static al-" + look.align}>{row(false)}</div> : <div className="tk-track" style={{ animationDuration: secs + "s" }}>{row(false)}{row(true)}</div>}
      </div>
      {look.mode !== "static" && <button type="button" className="tk-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the moving news bar" : "Pause the moving news bar"} aria-pressed={paused}>
        {paused ? <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg> : <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>}
      </button>}
      {!preview && <button type="button" className="tk-btn tk-x" onClick={() => { setClosed(true); try { sessionStorage.setItem("mfh-tk-closed", "1"); } catch {} }} aria-label="Close announcement"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" /></svg></button>}
    </div>
  );
}

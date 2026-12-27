"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import LiveBadge from "./LiveBadge";
import type { LiveStyle } from "@/lib/liveStyle";
import { TICKER_DEFAULT, TICKER_FONTS, tickerInWindow, type TickerStyle } from "@/lib/tickerStyle";

import { tickLookStyle, type TickLook } from "@/lib/offerTypes";
export type TickItem = { text: string; href: string; external?: boolean; look?: TickLook };
const SPEED = { slow: 0.46, normal: 0.3, fast: 0.17 } as const;
const SIZE = { s: 13, m: 14.5, l: 17 } as const;
const ICON = {
  star: <path d="M12 2l2.2 6.3L20.5 10l-5 3.9 1.8 6.6L12 16.8 6.7 20.5l1.8-6.6-5-3.9 6.3-1.7z" fill="currentColor" />,
  dot: <circle cx="12" cy="12" r="5" fill="currentColor" />,
  fish: <path d="M2 12c3-5 8-6 12-3l5-3-1.5 6L19 18l-5-3c-4 3-9 2-12-3zm13-1.4a1 1 0 1 0 0 .01z" fill="currentColor" />,
};

/** The moving news bar at the very top: offers and notices. Looks come from the admin (Offers → Moving bar style). Pauses on hover and with a button, and stands still for people who prefer less motion. */
export default function Ticker({ items, look = TICKER_DEFAULT, preview = false, live }: { items: TickItem[]; look?: TickerStyle; preview?: boolean; live?: LiveStyle | null }) {
  const [paused, setPaused] = useState(false), [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); }, []);
  void setPaused;
  const viewRef = useRef<HTMLDivElement>(null), listRef = useRef<HTMLUListElement>(null), [reps, setReps] = useState(1);
  // Repeat the messages until one set is wider than the bar, so the bar is never half empty while it moves.
  useLayoutEffect(() => {
    const m = () => { const v = viewRef.current?.clientWidth ?? 0, l = listRef.current?.scrollWidth ?? 0; if (v && l) setReps(Math.min(12, Math.max(1, Math.ceil(v / l)))); };
    m(); window.addEventListener("resize", m); return () => window.removeEventListener("resize", m);
  }, [items, look.font, look.size, look.weight, look.letter, look.icon, look.mode]);
  const [ri, setRi] = useState(0), [hold, setHold] = useState(false), many = items.length;
  useEffect(() => { if (look.mode !== "rotate" || many < 2 || hold) return; const t = setInterval(() => setRi((v) => (v + 1) % many), look.rotateSecs * 1000); return () => clearInterval(t); }, [look.mode, look.rotateSecs, many, hold]);
  const gf = ({ poppins: "Poppins:wght@400;500;700;800", inter: "Inter:wght@400;500;700;800", roboto: "Roboto:wght@400;500;700;900" } as Record<string, string>)[look.font];
  if (!items.length || (!preview && !tickerInWindow(look, now || undefined))) return null;
  const secs = Math.max(14, Math.round(items.reduce((n, i) => n + i.text.length, 0) * SPEED[look.speed])) * reps;
  const row = (hidden: boolean, k = 0, first = false) => (
    <ul key={k} ref={first ? listRef : undefined} className="tk-list" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <li key={i}>
          {look.icon !== "none" && <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">{ICON[look.icon]}</svg>}
          <a href={preview ? undefined : it.href} onClick={preview ? (e) => e.preventDefault() : undefined} style={tickLookStyle(it.look)} tabIndex={hidden || preview ? -1 : undefined} {...(it.external && !preview ? { target: "_blank", rel: "noreferrer" } : {})}>{it.text}</a>
        </li>
      ))}
    </ul>
  );
  const bw = look.borderStyle === "glow" ? 1 : look.borderW;
  const style = {
    "--tk-text": look.text, "--tk-border": look.border, color: look.text,
    background: `linear-gradient(90deg, ${look.bg1}, ${look.bgMid ? look.bgMid + ", " : ""}${look.bg2})`,
    borderBottom: bw ? `${look.borderStyle === "double" ? Math.max(3, bw) : bw}px ${look.borderStyle === "glow" ? "solid" : look.borderStyle} ${look.border}` : "none",
    fontFamily: TICKER_FONTS[look.font].css, letterSpacing: look.letter ? look.letter + "px" : undefined, lineHeight: look.lh, minHeight: look.barH || undefined, display: look.barH ? "flex" : undefined, alignItems: look.barH ? "center" : undefined, paddingInline: look.pad || undefined, fontSize: SIZE[look.size], fontWeight: Number(look.weight), textTransform: look.upper ? "uppercase" : "none",
    ...(bw && look.border2 && look.borderStyle === "solid" ? { borderBottom: `${bw}px solid transparent`, borderImage: `linear-gradient(90deg, ${look.border}, ${look.border2}) 1` } : {}),
    boxShadow: look.borderStyle === "glow" ? `0 0 14px -2px ${look.border}, 0 6px 18px -10px ${look.border}` : undefined,
  } as React.CSSProperties;
  return (
    <div className={`ticker dir-${look.dir} blink-${look.blink}` + (paused ? " paused" : "") + (look.pauseHover ? "" : " nohover") + (look.mode !== "scroll" ? " is-static" : "") + (!preview && !look.onMobile ? " hide-m" : "") + (!preview && !look.onDesktop ? " hide-d" : "") + (preview ? " preview" : "")} style={style} role="region" aria-label="Offers and news">
      {gf && <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${gf}&display=swap`} />}
      {live && <LiveBadge look={live} />}
      <div className="tk-view" ref={viewRef}>
        {look.mode === "rotate" ? <div className={"tk-static al-" + look.align} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} aria-live="off"><ul className="tk-list" key={ri}><li className="tk-rot">{(() => { const it = items[ri % many]; return <a style={tickLookStyle(it.look)} href={preview ? undefined : it.href} onClick={preview ? (e) => e.preventDefault() : undefined} {...(it.external && !preview ? { target: "_blank", rel: "noreferrer" } : {})}>{it.text}</a>; })()}</li></ul></div> : look.mode === "static" ? <div className={"tk-static al-" + look.align}>{row(false)}</div> : <div className="tk-track" style={{ animationDuration: secs + "s" }}>{Array.from({ length: reps * 2 }, (_, i) => row(i > 0, i, i === 0))}</div>}
      </div>
    </div>
  );
}

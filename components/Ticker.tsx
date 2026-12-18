"use client";
import { useState } from "react";

export type TickItem = { text: string; href: string; external?: boolean };

/** The moving news bar at the very top: offers and notices. Pauses on hover and with a button, and stands still for people who prefer less motion. */
export default function Ticker({ items }: { items: TickItem[] }) {
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;
  const secs = Math.max(18, Math.round(items.reduce((n, i) => n + i.text.length, 0) * 0.28));
  const row = (hidden: boolean) => (
    <ul className="tk-list" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <li key={i}>
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 2l2.2 6.3L20.5 10l-5 3.9 1.8 6.6L12 16.8 6.7 20.5l1.8-6.6-5-3.9 6.3-1.7z" fill="currentColor" /></svg>
          <a href={it.href} tabIndex={hidden ? -1 : undefined} {...(it.external ? { target: "_blank", rel: "noreferrer" } : {})}>{it.text}</a>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={"ticker" + (paused ? " paused" : "")} role="region" aria-label="Offers and news">
      <div className="tk-view">
        <div className="tk-track" style={{ animationDuration: secs + "s" }}>{row(false)}{row(true)}</div>
      </div>
      <button type="button" className="tk-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the moving news bar" : "Pause the moving news bar"} aria-pressed={paused}>
        {paused ? <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg> : <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>}
      </button>
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";

type V = { id: string; src: string; pinned: boolean };
const GAP = 14, SPEED = 70; // px per second of the gentle drift

/**
 * Customer videos and chats in an endless rolling strip. The cards drift slowly by themselves, the one in the middle grows and the
 * ones at the sides shrink and fade. The list is repeated three times and the scroll position jumps back by exactly one list
 * width, so there is never an empty edge. Touching, hovering or playing a video stops the drift; it picks up again a moment later.
 */
export default function ReviewVideos({ videos, title }: { videos: V[]; title?: string }) {
  const n = videos.length, loop = n >= 4, copies = loop ? 3 : 1;
  const track = useRef<HTMLDivElement>(null), hold = useRef(false), tween = useRef<{ from: number; to: number; t0: number } | null>(null), resumeAt = useRef(0);
  const [raw, setRaw] = useState(0), [playing, setPlaying] = useState<string | null>(null), playingRef = useRef<string | null>(null);
  playingRef.current = playing;
  const active = n ? ((raw % n) + n) % n : 0;

  useEffect(() => {
    const t = track.current; if (!t || !n) return;
    const kids = Array.from(t.children) as HTMLElement[];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = performance.now(), visible = true, lastRaw = -1;
    const setW = () => (kids[n]?.offsetLeft ?? 0) - (kids[0]?.offsetLeft ?? 0); // width of one full list
    if (loop) t.scrollLeft = setW();
    else t.scrollLeft = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 }); io.observe(t);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible || document.hidden) return;
      const w = setW();
      if (tween.current) { // previous / next buttons: a short eased slide
        const k = Math.min(1, (now - tween.current.t0) / 520), e = 1 - Math.pow(1 - k, 3);
        t.scrollLeft = tween.current.from + (tween.current.to - tween.current.from) * e;
        if (k >= 1) tween.current = null;
      } else if (loop && !reduce && !hold.current && !playingRef.current && now > resumeAt.current) t.scrollLeft += SPEED * dt;
      if (loop && w > 0) { // keep the position inside the middle copy; the jump is invisible because the copies are identical
        const sh = t.scrollLeft >= 2 * w ? -w : t.scrollLeft < w ? w : 0;
        if (sh) { t.scrollLeft += sh; if (tween.current) { tween.current.to += sh; tween.current.from += sh; } }
      }
      // the card nearest the middle is the big one
      const mid = t.scrollLeft + t.clientWidth / 2, cw = (kids[0]?.offsetWidth ?? 240) + GAP; let best = 0, bd = 1e9;
      for (let i = 0; i < kids.length; i++) {
        const el = kids[i], d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
        if (d < bd) { bd = d; best = i; }
        const k = Math.min(1, d / (cw * 1.6)), s = 1 - 0.12 * k;
        el.style.transform = `scale(${s.toFixed(3)})`; el.style.opacity = String((1 - 0.22 * k).toFixed(2));
      }
      if (best !== lastRaw) { lastRaw = best; setRaw(best); }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [n, loop]);

  // a video that leaves the middle stops
  useEffect(() => { if (playing && videos[active]?.id !== playing.split(":")[1]) { track.current?.querySelectorAll("video").forEach((v) => v.pause()); setPlaying(null); } }, [active, playing, videos]);
  if (!n) return null;

  const nudge = (d: number) => {
    const t = track.current; if (!t) return;
    const cw = (t.children[0] as HTMLElement).offsetWidth + GAP;
    tween.current = { from: t.scrollLeft, to: t.scrollLeft + d * cw, t0: performance.now() }; resumeAt.current = performance.now() + 2500;
  };
  const pause = (ms = 2500) => { resumeAt.current = performance.now() + ms; };
  function toggle(e: React.MouseEvent<HTMLButtonElement>, key: string) {
    const v = e.currentTarget.parentElement?.querySelector("video"); if (!v) return;
    track.current?.querySelectorAll("video").forEach((o) => { if (o !== v) o.pause(); });
    if (v.paused) { v.muted = false; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); setPlaying(key); } else { v.pause(); setPlaying(null); }
  }
  const items = Array.from({ length: copies }, (_, c) => videos.map((v, i) => ({ v, i, c, key: `${c}:${v.id}` }))).flat();
  return (
    <section className="rvid" aria-label="Happy customers">
      <div className="rvid-head"><h3>{title || "Happy customers"}</h3><p>Videos and messages our customers sent us.</p></div>
      <div className="rvid-wrap" onPointerEnter={() => { hold.current = true; }} onPointerLeave={() => { hold.current = false; pause(1200); }} onTouchStart={() => { hold.current = true; }} onTouchEnd={() => { hold.current = false; pause(3000); }} onFocus={() => { hold.current = true; }} onBlur={() => { hold.current = false; }}>
        {loop && <button type="button" className="rvid-nav prev" aria-label="Previous video" onClick={() => nudge(-1)}>‹</button>}
        <div className={"rvid-track" + (loop ? "" : " still")} ref={track} tabIndex={0} aria-roledescription="carousel" onWheel={() => pause()}>
          {items.map(({ v, i, c, key }, idx) => (
            <div key={key} className={"rvid-card" + (i === active ? " on" : "")} aria-hidden={c !== (loop ? 1 : 0)} aria-label={`Customer video ${i + 1} of ${n}`}>
              <video src={v.src + "#t=0.1"} poster={/^\/happy-customers\/hc-\d+\.mp4$/.test(v.src) ? v.src.replace(".mp4", ".jpg") : undefined} preload={Math.abs(idx - raw) <= 5 ? "metadata" : "none"} playsInline loop muted={playing !== key} onEnded={() => setPlaying(null)} tabIndex={-1} />
              <button type="button" className={"rvid-play" + (playing === key ? " is-on" : "")} aria-label={playing === key ? "Pause video" : "Play video"} onClick={(e) => toggle(e, key)} tabIndex={c === (loop ? 1 : 0) ? 0 : -1}><span aria-hidden="true" /></button>
            </div>
          ))}
        </div>
        {loop && <button type="button" className="rvid-nav next" aria-label="Next video" onClick={() => nudge(1)}>›</button>}
      </div>
      <div className="rvid-dots" aria-hidden="true">{n <= 12 ? videos.map((v, i) => <i key={v.id} className={i === active ? "on" : ""} />) : <small>{active + 1} / {n}</small>}</div>
    </section>
  );
}

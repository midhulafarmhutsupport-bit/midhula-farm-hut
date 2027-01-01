"use client";
import { useEffect, useRef, useState } from "react";

type V = { id: string; src: string; pinned: boolean };

/** Customer videos and chats in a swipeable slider: one picture-sized card at a time, the centred one is bigger. Tap a card to play it. */
export default function ReviewVideos({ videos, title }: { videos: V[]; title?: string }) {
  const track = useRef<HTMLDivElement>(null), hold = useRef(false), [active, setActive] = useState(0), [end, setEnd] = useState(false), [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => {
    const t = track.current; if (!t) return;
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      // wide screens: cards start at the left edge (no empty space), the first visible card counts as current; narrow screens: the centred card
      const wide = window.innerWidth >= 900, c = t.getBoundingClientRect(), mid = wide ? c.left + 8 : c.left + c.width / 2; let best = 0, d = 1e9;
      Array.from(t.children).forEach((el, i) => { const r = (el as HTMLElement).getBoundingClientRect(), dd = Math.abs((wide ? r.left : r.left + r.width / 2) - mid); if (dd < d) { d = dd; best = i; } });
      setActive(best); setEnd(t.scrollLeft + t.clientWidth >= t.scrollWidth - 4);
    }); };
    t.addEventListener("scroll", on, { passive: true }); on();
    return () => { t.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [videos.length]);
  // a video that slides out of the middle stops
  useEffect(() => { if (playing && videos[active]?.id !== playing) { track.current?.querySelectorAll("video").forEach((v) => v.pause()); setPlaying(null); } }, [active, playing, videos]);
  const n = videos.length;
  const goTo = (i: number) => { const t = track.current, el = t?.children[Math.max(0, Math.min(n - 1, i))] as HTMLElement | undefined; if (t && el) t.scrollTo({ left: window.innerWidth >= 900 ? el.offsetLeft - 8 : el.offsetLeft - (t.clientWidth - el.clientWidth) / 2, behavior: "smooth" }); };
  // moves on by itself every 5 seconds while nothing is playing; stops once the visitor touches or hovers it, and never for people who prefer less motion
  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => { if (!hold.current && !playing && !document.hidden) goTo(end || active + 1 >= n ? 0 : active + 1); }, 5000);
    return () => clearInterval(id);
  });
  if (!videos.length) return null;
  const go = (d: number) => { const t = track.current; if (!t) return; const w = (t.children[0] as HTMLElement | undefined)?.getBoundingClientRect().width ?? 240; t.scrollBy({ left: d * (w + 14), behavior: "smooth" }); };
  function toggle(e: React.MouseEvent<HTMLButtonElement>, id: string) {
    const v = e.currentTarget.parentElement?.querySelector("video"); if (!v) return;
    track.current?.querySelectorAll("video").forEach((o) => { if (o !== v) o.pause(); });
    if (v.paused) { v.muted = false; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); setPlaying(id); } else { v.pause(); setPlaying(null); }
  }
  return (
    <section className="rvid" aria-label="Happy customers">
      <div className="rvid-head"><h3>{title || "Happy customers"}</h3><p>Videos and messages our customers sent us.</p></div>
      <div className="rvid-wrap" onPointerEnter={() => { hold.current = true; }} onPointerLeave={() => { hold.current = false; }} onTouchStart={() => { hold.current = true; }} onFocus={() => { hold.current = true; }}>
        <button type="button" className="rvid-nav prev" aria-label="Previous video" onClick={() => go(-1)} disabled={active <= 0}>‹</button>
        <div className="rvid-track" ref={track} tabIndex={0} aria-roledescription="carousel">
          {videos.map((v, i) => (
            <div key={v.id} className={"rvid-card" + (i === active ? " on" : "")} aria-label={`Customer video ${i + 1} of ${videos.length}`}>
              <video src={v.src + "#t=0.1"} preload={Math.abs(i - active) <= 1 ? "metadata" : "none"} playsInline loop muted={playing !== v.id} onEnded={() => setPlaying(null)} />
              <button type="button" className={"rvid-play" + (playing === v.id ? " is-on" : "")} aria-label={playing === v.id ? "Pause video" : "Play video"} onClick={(e) => toggle(e, v.id)}><span aria-hidden="true" /></button>
            </div>
          ))}
        </div>
        <button type="button" className="rvid-nav next" aria-label="Next video" onClick={() => go(1)} disabled={end || active >= videos.length - 1}>›</button>
      </div>
      <div className="rvid-dots" aria-hidden="true">{videos.length <= 12 && videos.map((v, i) => <i key={v.id} className={i === active ? "on" : ""} />)}{videos.length > 12 && <small>{active + 1} / {videos.length}</small>}</div>
    </section>
  );
}

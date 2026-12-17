"use client";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/data";

export type ReelView = { id: string; code: string; kind: string; title: string; slugs: string[]; names: string[]; video?: string | null };

// Instagram's embed draws a profile bar above the video and a "View more" bar below it. We only want the video,
// so the embed is cropped: HEAD / FOOT are the heights of those bars. Instagram reports the embed height so the crop fits each video.
const HEAD = 70, FOOT = 150;

function Player({ r }: { r: ReelView }) {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== "https://www.instagram.com") return;
      try {
        const d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (d?.type === "MEASURE" && typeof d.details?.height === "number") {
          const ifr = document.getElementById("ig-" + r.id) as HTMLIFrameElement | null;
          if (ifr && e.source === ifr.contentWindow) setH(d.details.height);
        }
      } catch { /* ignore */ }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [r.id]);
  const total = h ?? 620, view = Math.max(280, total - HEAD - FOOT);
  return (
    <div className="reel-frame" style={{ height: view }}>
      <iframe id={"ig-" + r.id} title={r.title || "Instagram reel"} src={`https://www.instagram.com/${r.kind}/${r.code}/embed/`} allowFullScreen scrolling="no" style={{ height: total, marginTop: -HEAD }} />
    </div>
  );
}

/** The reel's own video file: plays by itself (muted) while on screen, like scrolling reels. Tap = pause/play, speaker button = sound. */
function VideoPlayer({ src, title }: { src: string; title: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true), [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = v.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.6) el.play().then(() => setPaused(false)).catch(() => {});
      else el.pause();
    }, { threshold: [0, 0.6] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="reel-vid">
      <video ref={v} src={src + "#t=0.1"} muted={muted} loop playsInline preload="metadata" aria-label={title || "Reel video"} onClick={() => { const el = v.current; if (!el) return; if (el.paused) { el.play(); setPaused(false); } else { el.pause(); setPaused(true); } }} />
      {paused && <span className="rv-pause" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>}
      <button type="button" className="rv-mute" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? "🔇" : "🔊"}</button>
    </div>
  );
}

/** Latest Instagram reels: only the video. The video loads when tapped, so the page stays fast. Fish tagged in the video (automatically or by hand) get an Order button. */
export default function Reels({ reels, find, orderHref, onOrder, onSee, label, askHref, askLabel }: {
  reels: ReelView[]; find: (slug: string) => Product | undefined;
  orderHref: (p: Product) => string; onOrder: (p: Product) => void; onSee: (p: Product) => void; label: (p: Product) => string;
  askHref: (text: string) => string; askLabel: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (!reels.length) return null;
  return (
    <section className="reels wrap" id="reels" aria-labelledby="reels-h">
      <div className="sec-head"><h2 id="reels-h">Latest reels</h2><p>Watch our newest videos and order the fish you see, straight from the video.</p></div>
      <div className="reel-row">
        {reels.map((r) => {
          const fish = r.slugs.map(find).filter(Boolean) as Product[];
          const link = `https://www.instagram.com/${r.kind}/${r.code}/`;
          return (
            <article className="reel-card" key={r.id}>
              <div className="reel-media">
                {r.video ? <VideoPlayer src={r.video} title={r.title} /> : open === r.id ? <Player r={r} /> : (
                  <button type="button" className="reel-play" onClick={() => setOpen(r.id)} aria-label={"Play " + (r.title || "reel")}>
                    <span className="play-ico"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>
                    <b>{r.title || "Watch this reel"}</b><small>Tap to play</small>
                  </button>
                )}
              </div>
              <div className="reel-fish">
                {(fish.length > 0 || r.names.length > 0) && <span className="rf-h">Order the fish in this video</span>}
                {fish.map((p) => (
                  <div className="rf-row" key={p.name}>
                    <button type="button" className="rf-name" onClick={() => onSee(p)}>{p.name}</button>
                    <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={orderHref(p)} onClick={() => onOrder(p)}>{label(p)}</a>
                  </div>
                ))}
                {r.names.map((n) => (
                  <div className="rf-row" key={n}>
                    <span className="rf-name plain">{n}</span>
                    <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={askHref(`Hi Midhula Farm Hut, I'm interested in: ${n} (from your reel ${link}). Is it available?`)}>{askLabel}</a>
                  </div>
                ))}
                {fish.length === 0 && r.names.length === 0 && (
                  <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={askHref(`Hi Midhula Farm Hut, I saw this reel and I'd like to order the fish in it: ${link}`)}>{askLabel}</a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

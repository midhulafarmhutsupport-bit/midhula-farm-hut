"use client";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/data";

export type ReelView = { id: string; code: string; kind: string; title: string; slugs: string[]; names: string[] };

// Instagram's embed draws a profile bar above the video and a "View more" bar below it. We only want the video,
// so the embed is cropped: HEAD / FOOT are the heights of those bars. Instagram reports the embed height so the crop fits each video.
const HEAD = 70, FOOT = 46;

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
                {open === r.id ? <Player r={r} /> : (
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

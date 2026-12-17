"use client";
import { useState } from "react";
import type { Product } from "@/lib/data";

export type ReelView = { id: string; code: string; kind: string; title: string; slugs: string[] };

/** Latest Instagram reels. The video loads only when tapped, so the page stays fast. Every tagged fish has its own Order button. */
export default function Reels({ reels, find, orderHref, onOrder, onSee, label }: {
  reels: ReelView[]; find: (slug: string) => Product | undefined;
  orderHref: (p: Product) => string; onOrder: (p: Product) => void; onSee: (p: Product) => void; label: (p: Product) => string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (!reels.length) return null;
  return (
    <section className="reels wrap" id="reels" aria-labelledby="reels-h">
      <div className="sec-head"><h2 id="reels-h">Latest reels</h2><p>Watch our newest videos from Instagram and order the fish you see, straight from the video.</p></div>
      <div className="reel-row">
        {reels.map((r) => {
          const fish = r.slugs.map(find).filter(Boolean) as Product[];
          return (
            <article className="reel-card" key={r.id}>
              <div className="reel-media">
                {open === r.id ? (
                  <iframe title={r.title || "Instagram reel"} src={`https://www.instagram.com/${r.kind}/${r.code}/embed/`} loading="lazy" allowFullScreen scrolling="no" />
                ) : (
                  <button type="button" className="reel-play" onClick={() => setOpen(r.id)} aria-label={"Play " + (r.title || "reel")}>
                    <span className="play-ico"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>
                    <b>{r.title || "Watch this reel"}</b><small>Tap to play</small>
                  </button>
                )}
              </div>
              {fish.length > 0 && (
                <div className="reel-fish">
                  <span className="rf-h">Fish in this video</span>
                  {fish.map((p) => (
                    <div className="rf-row" key={p.name}>
                      <button type="button" className="rf-name" onClick={() => onSee(p)}>{p.name}</button>
                      <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={orderHref(p)} onClick={() => onOrder(p)}>{label(p)}</a>
                    </div>
                  ))}
                </div>
              )}
              <a className="reel-ig" href={`https://www.instagram.com/${r.kind}/${r.code}/`} target="_blank" rel="noreferrer">Open on Instagram</a>
            </article>
          );
        })}
      </div>
    </section>
  );
}

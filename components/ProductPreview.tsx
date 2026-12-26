"use client";
import { useEffect, useState } from "react";
import { WaGlyph } from "./SocialIcon";
import type { Product } from "@/lib/data";
import { kindOf, KIND_NAME } from "@/lib/kind";

type Fact = [string, string];
/** One preview for plants, fish food and accessories (fish use the aquarium). Content depends on the category only. */
export default function ProductPreview({ p, images, price, avail, orderHref, orderLabel, onOrder, onClose, facts = [], level, tips = [], related = [], onRelated, note }: {
  p: Product; images: string[]; price: React.ReactNode; avail: string | null; orderHref: string; orderLabel: string; onOrder: () => void; onClose: () => void; facts?: Fact[]; level?: string; tips?: string[]; related?: string[]; onRelated?: (name: string) => void; note?: string;
}) {
  const [i, setI] = useState(0);
  const kind = kindOf(p.cat), n = images.length;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (n > 1 && e.key === "ArrowRight") setI((x) => (x + 1) % n); if (n > 1 && e.key === "ArrowLeft") setI((x) => (x - 1 + n) % n); };
    window.addEventListener("keydown", k); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [n, onClose]);
  const rows: Fact[] = [];
  if (kind === "food") { if (p.brand) rows.push(["Brand", p.brand]); if (p.pack) rows.push(["Pack size", p.pack]); }
  if (kind !== "food" && p.pack) rows.push(["Size", p.pack]);
  rows.push(...facts);
  return (
    <div className="pv-back" role="dialog" aria-modal="true" aria-labelledby="pv-h" onClick={onClose}>
      <div className="pv" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="pv-x" onClick={onClose} aria-label="Close">&times;</button>
        <div className="pv-media">
          <div className="pv-main">
            {n > 0 ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={images[i]} alt={`${p.name}, photo ${i + 1} of ${n}`} /> : <span className="pv-none">No photo yet</span>}
            {n > 1 && <>
              <button type="button" className="pv-n pv-prev" onClick={() => setI((x) => (x - 1 + n) % n)} aria-label="Previous photo">&lsaquo;</button>
              <button type="button" className="pv-n pv-next" onClick={() => setI((x) => (x + 1) % n)} aria-label="Next photo">&rsaquo;</button>
            </>}
          </div>
          {n > 1 && <div className="pv-thumbs">{images.map((src, k) => <button key={src} type="button" className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={`Photo ${k + 1}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" loading="lazy" /></button>)}</div>}
        </div>
        <div className="pv-info">
          <span className={"pv-kind k-" + kind}>{KIND_NAME[kind]}</span>
          <h2 id="pv-h">{p.name}</h2>
          <div className="pv-price">{price}</div>
          {avail && <p className={"pv-avail a-" + (p.avail ?? "in_stock")}>{avail}</p>}
          {p.desc && <p className="pv-desc">{p.desc}</p>}
          {level && <p className="pv-level">Care level: <b>{level}</b></p>}
          {rows.length > 0 && <dl className="pv-facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          {kind === "gear" && p.specs && <div className="pv-specs"><h3>Specifications</h3><ul>{p.specs.split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => <li key={l}>{l}</li>)}</ul></div>}
          {tips.length > 0 && <div className="pv-specs"><h3>Care tips</h3><ul>{tips.map((t) => <li key={t}>{t}</li>)}</ul><small className="pv-gen">Typical care for this kind of fish, not a promise about one fish.</small></div>}
          {related.length > 0 && <div className="pv-rel"><h3>More from this group</h3><div>{related.map((n) => <button key={n} type="button" onClick={() => onRelated?.(n)}>{n}</button>)}</div></div>}
          {note && <p className="pv-note">{note}</p>}
          <a className="btn btn-wa pv-order" href={orderHref} target="_blank" rel="noreferrer" onClick={onOrder}><WaGlyph size={16} />{orderLabel}</a>
        </div>
      </div>
    </div>
  );
}

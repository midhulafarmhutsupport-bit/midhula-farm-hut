"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type Suggest = { slug: string; name: string; label: string; img?: string };
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
/** Same idea as the website search: a picture, the name and the type, for every match. */
export function matches(items: Suggest[], q: string, skip: string[] = [], max = 8) {
  const t = norm(q); if (!t) return [];
  const words = t.split(" ");
  return items.filter((i) => !skip.includes(i.slug)).map((i) => { const n = norm(i.name), l = norm(i.label); const sc = n.startsWith(t) ? 3 : words.every((w) => n.includes(w)) ? 2 : words.every((w) => (n + " " + l).includes(w)) ? 1 : 0; return { i, sc }; }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, max).map((x) => x.i);
}
export default function ProductSuggest({ items, value, onChange, onPick, skip, placeholder, ariaLabel, name, inputType = "text", maxLength, className, children }: {
  items: Suggest[]; value: string; onChange: (v: string) => void; onPick: (s: Suggest) => void; skip?: string[]; placeholder?: string; ariaLabel: string; name?: string; inputType?: string; maxLength?: number; className?: string; children?: ReactNode;
}) {
  const [open, setOpen] = useState(false), [cur, setCur] = useState(0), box = useRef<HTMLDivElement>(null);
  const hits = open ? matches(items, value, skip) : [];
  useEffect(() => { const f = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f); }, []);
  const choose = (s: Suggest) => { onPick(s); setOpen(false); };
  return (
    <div className="ps-wrap" ref={box}>
      <input className={className} name={name} type={inputType} value={value} maxLength={maxLength} placeholder={placeholder} aria-label={ariaLabel} autoComplete="off" role="combobox" aria-expanded={hits.length > 0} aria-autocomplete="list"
        onChange={(e) => { onChange(e.target.value); setOpen(true); setCur(0); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); else if (hits.length && e.key === "ArrowDown") { e.preventDefault(); setCur((cur + 1) % hits.length); } else if (hits.length && e.key === "ArrowUp") { e.preventDefault(); setCur((cur + hits.length - 1) % hits.length); } else if (hits.length && e.key === "Enter" && open) { e.preventDefault(); choose(hits[cur] ?? hits[0]); } }} />
      {children}
      {hits.length > 0 && (
        <div className="ps-list" role="listbox" aria-label="Matching products">
          {hits.map((s, k) => (
            <button type="button" role="option" aria-selected={k === cur} key={s.slug} className={"ps-row" + (k === cur ? " on" : "")} onMouseEnter={() => setCur(k)} onClick={() => choose(s)}>
              <span className="ps-th">{s.img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.img} alt="" loading="lazy" /> : null}</span>
              <span className="ps-tx"><b>{s.name}</b><small>{s.label}</small></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";
import { useState } from "react";

/** Pick the fish that make up a mixed pack. The website then shows these fish's pictures for the pack. */
export default function MixPicker({ form, options, selected }: { form: string; options: { slug: string; name: string }[]; selected: string[] }) {
  const [q, setQ] = useState(""), [n, setN] = useState(selected.length);
  return (
    <div className="mixp" data-nosave-toggle>
      <input type="hidden" form={form} name="mix_f" value="1" />
      <div className="mixp-h"><b>{n ? `${n} fish in this mix` : "Not a mix"}</b><small className="adm-muted">Tick the fish in this pack. Its pictures are then shown on the website. Leave all unticked if it is not a mix.</small></div>
      <input type="search" placeholder="Search fish…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search fish" data-nosave />
      <div className="mixp-l" onChange={(e) => setN(Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLInputElement>("input:checked")).length)}>
        {options.map((o) => (
          <label key={o.slug} className="inl" hidden={!!q && !o.name.toLowerCase().includes(q.toLowerCase())}>
            <input type="checkbox" form={form} name="mix" value={o.slug} defaultChecked={selected.includes(o.slug)} /> {o.name}
          </label>
        ))}
      </div>
    </div>
  );
}

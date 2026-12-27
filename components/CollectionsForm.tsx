"use client";
import { useState, useTransition } from "react";
import { saveCollections } from "@/app/admin/actions";
import ProductSuggest from "./ProductSuggest";
import { COLLECTIONS_DEFAULT, type Collection, type Collections } from "@/lib/homeCollections";

type Item = { slug: string; name: string; label: string; img?: string };
export default function CollectionsForm({ initial, items }: { initial: Collections; items: Item[] }) {
  const [c, setC] = useState<Collections>(initial), [msg, setMsg] = useState(""), [pending, start] = useTransition(), [q, setQ] = useState("");
  const part = (k: "arrivals" | "favs", v: Partial<Collection>) => setC({ ...c, [k]: { ...c[k], ...v } });
  const name = (sl: string) => items.find((i) => i.slug === sl)?.name ?? sl;
  const save = () => start(async () => { const r = await saveCollections(JSON.stringify(c)); setMsg(r.ok ? "Saved. The website updates within a minute." : r.error ?? "Could not save"); });
  const block = (k: "arrivals" | "favs", title: string) => (
    <fieldset className="adm-card" style={{ margin: "0 0 16px", padding: 16 }}>
      <legend><b>{title}</b></legend>
      <label className="chk"><input type="checkbox" checked={c[k].on} onChange={(e) => part(k, { on: e.target.checked })} /> Show this section on the website</label>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginTop: 8 }}>
        <label>Heading<input value={c[k].title} maxLength={60} onChange={(e) => part(k, { title: e.target.value })} /></label>
        <label>Subtitle<input value={c[k].sub} maxLength={120} onChange={(e) => part(k, { sub: e.target.value })} /></label>
        <label>How many products<select value={c[k].limit} onChange={(e) => part(k, { limit: Number(e.target.value) })}>{[2, 3, 4, 6, 8, 12].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        <label>Button words<input value={c[k].cta} maxLength={30} onChange={(e) => part(k, { cta: e.target.value })} /></label>
        <label>Button goes to<input value={c[k].href} maxLength={200} onChange={(e) => part(k, { href: e.target.value })} placeholder="#shop or https://…" /></label>
      </div>
    </fieldset>
  );
  return (
    <div>
      {block("arrivals", "New Arrivals")}
      {block("favs", "Customer Favourites")}
      <fieldset className="adm-card" style={{ margin: "0 0 16px", padding: 16 }}>
        <legend><b>Products in Customer Favourites</b></legend>
        <p className="adm-muted" style={{ margin: "0 0 8px" }}>You decide this list. Nothing is claimed from sales. Up to 12; the first ones are shown, up to the number set above.</p>
        <ProductSuggest items={items} value={q} onChange={setQ} onPick={(s) => { if (!c.favs.slugs.includes(s.slug) && c.favs.slugs.length < 12) setC({ ...c, favs: { ...c.favs, slugs: [...c.favs.slugs, s.slug] } }); setQ(""); }} placeholder="Search a product to add…" ariaLabel="Add a favourite product" maxLength={60} />
        <ol style={{ margin: "10px 0 0", paddingLeft: 20, display: "grid", gap: 6 }}>
          {c.favs.slugs.map((sl, i) => (
            <li key={sl}>{name(sl)}{" "}
              <button type="button" className="sec sm" disabled={i === 0} onClick={() => { const a = [...c.favs.slugs]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; setC({ ...c, favs: { ...c.favs, slugs: a } }); }} aria-label={`Move ${name(sl)} up`}>&uarr;</button>{" "}
              <button type="button" className="sec sm" onClick={() => setC({ ...c, favs: { ...c.favs, slugs: c.favs.slugs.filter((x) => x !== sl) } })} aria-label={`Remove ${name(sl)}`}>&times;</button></li>
          ))}
          {!c.favs.slugs.length && <li style={{ listStyle: "none", marginLeft: -20 }} className="adm-muted">None yet. This section stays hidden until you add a product.</li>}
        </ol>
      </fieldset>
      <p><button type="button" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save"}</button>{" "}
        <button type="button" className="sec" onClick={() => setC({ arrivals: COLLECTIONS_DEFAULT.arrivals, favs: { ...COLLECTIONS_DEFAULT.favs, slugs: c.favs.slugs } })}>Reset words</button> {msg && <span role="status">{msg}</span>}</p>
    </div>
  );
}

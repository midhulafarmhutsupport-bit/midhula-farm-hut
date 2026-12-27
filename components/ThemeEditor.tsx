"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { publishTheme, saveThemeDraft } from "@/app/admin/actions";
import TickerStyleForm from "./TickerStyleForm";
import HeroForm from "./HeroForm";
import type { Draft } from "./PreviewFrame";
import { PLACES, SECTION_TYPES, blockDefault, safeUrl, sectionDefault, secImg, uid, youtubeEmbed, type Block, type Section, type SectionType } from "@/lib/sections";

type Opt = { slug: string; name: string };
const DEVICES = { desktop: ["Desktop", "100%"], tablet: ["Tablet", "820px"], mobile: ["Mobile", "390px"] } as const;
type Dev = keyof typeof DEVICES;
const PAGES: [string, string][] = [["#shop", "Catalogue"], ["#offers", "Offers"], ["#aquarium", "Aquarium"], ["#reels", "Reels"], ["#order", "How to order"], ["#why", "About"], ["#contact", "Contact"], ["/offers", "Offers page"], ["/blog", "Blog"]];

/** One link field: where a button or picture goes. Stores one safe string (see safeUrl). */
function LinkField({ value, onChange, sections }: { value: string; onChange: (v: string) => void; sections: Section[] }) {
  const kind = !value ? "none" : value.startsWith("wa:") ? "wa" : value.startsWith("#sx-") ? "sec" : value.startsWith("#") || (value.startsWith("/") && PAGES.some((p) => p[0] === value)) ? "page" : value.startsWith("/") ? "path" : "ext";
  const [k, setK] = useState(kind);
  const bad = value === "" && k === "ext" ? false : false;
  void bad;
  return (
    <div className="te-link">
      <select value={k} onChange={(e) => { const n = e.target.value; setK(n); onChange(n === "none" ? "" : n === "wa" ? "wa:Hello Midhula Farm Hut" : n === "page" ? PAGES[0][0] : n === "sec" ? (sections[0] ? "#sx-" + sections[0].id : "") : n === "path" ? "/" : "https://"); }} aria-label="Link type">
        <option value="none">No link</option><option value="page">Website section or page</option><option value="sec">Scroll to a section I built</option><option value="wa">WhatsApp message</option><option value="path">Other page on this site</option><option value="ext">External website</option>
      </select>
      {k === "page" && <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Where">{PAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
      {k === "sec" && <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Section">{sections.map((s) => <option key={s.id} value={"#sx-" + s.id}>{s.name}</option>)}</select>}
      {k === "wa" && <input value={value.slice(3)} onChange={(e) => onChange("wa:" + e.target.value)} placeholder="Message that opens in WhatsApp" maxLength={200} aria-label="WhatsApp message" />}
      {(k === "path" || k === "ext") && <input value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder={k === "ext" ? "https://…" : "/offers"} aria-label="Link" aria-invalid={!!value && !safeUrl(value)} />}
      {value && !safeUrl(value) && <small className="te-err">Use a link starting with https://, / or #.</small>}
    </div>
  );
}

function Colour({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="te-f"><span>{label}</span>
      <span className="te-col"><input type="color" value={value || "#0f5c63"} onChange={(e) => onChange(e.target.value)} aria-label={label + " picker"} />
        <input value={value} onChange={(e) => { const v = e.target.value.trim(); if (v === "" || /^#?[0-9a-fA-F]{0,6}$/.test(v)) onChange(v === "" ? "" : "#" + v.replace("#", "")); }} placeholder="Default" maxLength={7} aria-label={label + " HEX"} />
        {value && <button type="button" className="sec sm" onClick={() => onChange("")}>Reset</button>}</span></label>
  );
}

async function uploadImage(f: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new Error("Please choose a JPG, PNG or WEBP picture.");
  if (f.size > 12 * 1024 * 1024) throw new Error("That picture is over 12 MB.");
  const bmp = await createImageBitmap(f), sc = Math.min(1, 1600 / bmp.width), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("x"))), "image/webp", 0.85));
  const name = "sec-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
  const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
  if (error) throw new Error("Could not upload the picture.");
  return name;
}
function Pic({ value, onChange, label, onErr }: { value: string; onChange: (v: string) => void; label: string; onErr: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="te-pic"><span>{label}</span>
      {value && /* eslint-disable-next-line @next/next/no-img-element */ <img src={secImg(value)} alt="" />}
      <span className="te-row">
        <label className="te-up sec">{busy ? "Uploading…" : value ? "Replace" : "Upload picture"}<input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); try { onChange(await uploadImage(f)); } catch (x) { onErr((x as Error).message); } setBusy(false); }} /></label>
        {value && <button type="button" className="sec sm" onClick={() => onChange("")}>Remove</button>}
      </span>
    </div>
  );
}

function BlockEditor({ s, b, set, sections, products, cats, onErr }: { s: Section; b: Block; set: (p: Partial<Block>) => void; sections: Section[]; products: Opt[]; cats: { key: string; label: string }[]; onErr: (m: string) => void }) {
  const t = s.type, btn = t === "image-text" || t === "banner", f = (k: keyof Block, l: string, max = 80, area = false) => (
    <label className="te-f"><span>{l}</span>{area ? <textarea rows={3} value={b[k] as string} maxLength={max} onChange={(e) => set({ [k]: e.target.value })} /> : <input value={b[k] as string} maxLength={max} onChange={(e) => set({ [k]: e.target.value })} />}</label>);
  return (
    <div className="te-blk-body">
      {t === "gallery" && <><Pic value={b.img} onChange={(v) => set({ img: v })} label="Picture" onErr={onErr} />{f("title", "Caption (optional)")}</>}
      {t === "categories" && <label className="te-f"><span>Fish type</span><select value={b.slug} onChange={(e) => set({ slug: e.target.value })}><option value="">Choose…</option>{cats.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>}
      {t === "showcase" && <>
        <label className="te-f"><span>This item is a</span><select value={b.kind} onChange={(e) => set({ kind: e.target.value as Block["kind"] })}><option value="card">Product card</option><option value="image">Picture</option><option value="video">Video (YouTube link)</option></select></label>
        {b.kind === "card" && <label className="te-f"><span>Product</span><select value={b.slug} onChange={(e) => set({ slug: e.target.value })}><option value="">Choose…</option>{products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>}
        {b.kind === "image" && <><Pic value={b.img} onChange={(v) => set({ img: v })} label="Picture" onErr={onErr} />{f("title", "Caption (optional)")}<div className="te-f"><span>Link when tapped (optional)</span><LinkField value={b.url} onChange={(v) => set({ url: v })} sections={sections} /></div></>}
        {b.kind === "video" && <>{f("video", "YouTube link", 200)}{f("title", "Caption (optional)")}</>}
      </>}
      {t === "featured" && <label className="te-f"><span>Product</span><select value={b.slug} onChange={(e) => set({ slug: e.target.value })}><option value="">Choose…</option>{products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>}
      {t === "features" && <>{f("icon", "Emoji or symbol", 4)}{f("title", "Heading")}{f("text", "Words", 400, true)}</>}
      {t === "text" && <>{f("title", "Small heading (optional)")}{f("text", "Paragraph", 400, true)}</>}
      {t === "image-text" && !b.label && !b.url && f("text", "Paragraph", 400, true)}
      {btn && <>{f("label", "Button words", 30)}<div className="te-f"><span>Button link</span><LinkField value={b.url} onChange={(v) => set({ url: v })} sections={sections} /></div>
        <div className="te-row"><label className="te-f"><span>Style</span><select value={b.style} onChange={(e) => set({ style: e.target.value as Block["style"] })}><option value="filled">Filled</option><option value="outline">Outline</option><option value="text">Text link</option></select></label>
          <label className="te-chk"><input type="checkbox" checked={b.newTab} onChange={(e) => set({ newTab: e.target.checked })} /> Open in new tab</label></div></>}
    </div>
  );
}

function SectionPanel({ s, upd, sections, products, cats, onErr }: { s: Section; upd: (p: Partial<Section>) => void; sections: Section[]; products: Opt[]; cats: { key: string; label: string }[]; onErr: (m: string) => void }) {
  const [openB, setOpenB] = useState<string | null>(null), [drag, setDrag] = useState<number | null>(null);
  const setB = (id: string, p: Partial<Block>) => upd({ blocks: s.blocks.map((b) => (b.id === id ? { ...b, ...p } : b)) });
  const mvB = (i: number, d: number) => { const a = [...s.blocks], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; upd({ blocks: a }); };
  const noBlocks = s.type === "offers" || s.type === "video";
  const blockWord = { "image-text": "Paragraph or button", gallery: "Picture", categories: "Fish type", featured: "Product", showcase: "Card, picture or video", features: "Feature", text: "Paragraph", banner: "Button" }[s.type as string] ?? "Block";
  return (
    <div className="te-form">
      <label className="te-f"><span>Name in the editor</span><input value={s.name} maxLength={40} onChange={(e) => upd({ name: e.target.value })} /></label>
      <label className="te-f"><span>Where on the home page</span><select value={s.place} onChange={(e) => upd({ place: e.target.value as Section["place"] })}>{PLACES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
      <label className="te-f"><span>Heading</span><input value={s.title} maxLength={100} onChange={(e) => upd({ title: e.target.value })} /></label>
      <label className="te-f"><span>Short line under the heading</span><textarea rows={2} value={s.sub} maxLength={300} onChange={(e) => upd({ sub: e.target.value })} /></label>
      {s.type === "image-text" && <><Pic value={s.img} onChange={(v) => upd({ img: v })} label="Picture" onErr={onErr} /><label className="te-chk"><input type="checkbox" checked={s.imgRight} onChange={(e) => upd({ imgRight: e.target.checked })} /> Picture on the right</label></>}
      {s.type === "video" && <label className="te-f"><span>YouTube link</span><input value={s.video} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => upd({ video: e.target.value.trim() })} aria-invalid={!!s.video && !youtubeEmbed(s.video)} />{s.video && !youtubeEmbed(s.video) && <small className="te-err">Paste a YouTube video link.</small>}</label>}
      {!noBlocks && <div className="te-blocks"><b>{blockWord}s</b>
        {s.blocks.map((b, i) => (
          <div key={b.id} className={"te-blk" + (openB === b.id ? " open" : "")} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag === null || drag === i) return; const a = [...s.blocks]; const [m] = a.splice(drag, 1); a.splice(i, 0, m); upd({ blocks: a }); setDrag(null); }}>
            <div className="te-blk-h"><span className="te-grip" aria-hidden="true">⋮⋮</span><button type="button" className="te-blk-t" onClick={() => setOpenB(openB === b.id ? null : b.id)} aria-expanded={openB === b.id}>{b.title || b.label || b.text.slice(0, 24) || (b.img ? "Picture" : blockWord + " " + (i + 1))}</button>
              <button type="button" className="sec sm" aria-label="Move up" onClick={() => mvB(i, -1)} disabled={i === 0}>↑</button><button type="button" className="sec sm" aria-label="Move down" onClick={() => mvB(i, 1)} disabled={i === s.blocks.length - 1}>↓</button>
              <button type="button" className="sec sm" aria-label="Duplicate" onClick={() => { const a = [...s.blocks]; a.splice(i + 1, 0, { ...b, id: uid() }); upd({ blocks: a }); }}>⧉</button>
              <button type="button" className="sec sm" aria-label="Delete" onClick={() => upd({ blocks: s.blocks.filter((x) => x.id !== b.id) })}>✕</button></div>
            {openB === b.id && <BlockEditor s={s} b={b} set={(p) => setB(b.id, p)} sections={sections} products={products} cats={cats} onErr={onErr} />}
          </div>
        ))}
        {s.blocks.length < 24 && <button type="button" className="sec" onClick={() => { const nb = blockDefault(); if (s.type === "banner" || s.type === "image-text") { nb.label = "Button"; nb.url = "wa:Hello Midhula Farm Hut"; } upd({ blocks: [...s.blocks, nb] }); setOpenB(null); }}>+ Add {blockWord.toLowerCase()}</button>}
      </div>}
      <details className="te-det"><summary>Look and spacing</summary>
        <Colour label="Background colour" value={s.bg} onChange={(v) => upd({ bg: v })} />
        <Pic value={s.bgImg} onChange={(v) => upd({ bgImg: v })} label="Background picture" onErr={onErr} />
        {s.bgImg && <label className="te-f"><span>Darkening over the picture {s.bgOv}%</span><input type="range" min={0} max={80} value={s.bgOv} onChange={(e) => upd({ bgOv: Number(e.target.value) })} /></label>}
        <Colour label="Text colour" value={s.fg} onChange={(v) => upd({ fg: v })} />
        <label className="te-f"><span>Space above and below</span><select value={s.pad} onChange={(e) => upd({ pad: e.target.value as Section["pad"] })}><option value="s">Small</option><option value="m">Medium</option><option value="l">Large</option></select></label>
        <label className="te-f"><span>Text alignment</span><select value={s.align} onChange={(e) => upd({ align: e.target.value as Section["align"] })}><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option></select></label>
        <label className="te-chk"><input type="checkbox" checked={s.wide} onChange={(e) => upd({ wide: e.target.checked })} /> Full width</label>
        <label className="te-chk"><input type="checkbox" checked={s.hideM} onChange={(e) => upd({ hideM: e.target.checked })} /> Hide on phones</label>
        <label className="te-chk"><input type="checkbox" checked={s.hideD} onChange={(e) => upd({ hideD: e.target.checked })} /> Hide on computers</label>
      </details>
    </div>
  );
}

export default function ThemeEditor({ published, draft, draftAt, announcement, products, categories, previewSrc = "/theme-preview" }: { previewSrc?: string; published: Draft; draft: Draft | null; draftAt: string | null; announcement: string; products: Opt[]; categories: { key: string; label: string }[] }) {
  const start = draft ?? published;
  const [d, setD] = useState<Draft>(start), [rev, setRev] = useState(0), [sel, setSel] = useState("hero"), [dev, setDev] = useState<Dev>("desktop"), [add, setAdd] = useState(false);
  const [note, setNote] = useState<{ t: "ok" | "err"; m: string } | null>(null), [pending, go] = useTransition(), [ready, setReady] = useState(false), [dragS, setDragS] = useState<number | null>(null);
  const cur = JSON.stringify(d), [draftJ, setDraftJ] = useState(JSON.stringify(start)), [pubJ, setPubJ] = useState(JSON.stringify(published));
  const unsaved = cur !== draftJ, unpublished = cur !== pubJ;
  const frame = useRef<HTMLIFrameElement>(null), hist = useRef<{ s: string[]; i: number }>({ s: [JSON.stringify(start)], i: 0 });
  const [, tick] = useState(0);

  // preview bridge
  const send = useCallback((m: unknown) => frame.current?.contentWindow?.postMessage(m, location.origin), []);
  useEffect(() => { if (ready) send({ type: "draft", draft: d }); }, [cur, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) send({ type: "select", id: sel }); }, [sel, ready, send]);
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin !== location.origin) return; if (e.data?.type === "ready") setReady(true); if (e.data?.type === "pick") setSel(String(e.data.id)); };
    window.addEventListener("message", on); return () => window.removeEventListener("message", on);
  }, []);
  // undo / redo history (a pause of half a second ends one step)
  useEffect(() => { const t = setTimeout(() => { const h = hist.current; if (h.s[h.i] === cur) return; h.s = [...h.s.slice(0, h.i + 1), cur].slice(-60); h.i = h.s.length - 1; tick((n) => n + 1); }, 500); return () => clearTimeout(t); }, [cur]);
  const jump = (to: number) => { const h = hist.current; if (to < 0 || to >= h.s.length) return; h.i = to; setD(JSON.parse(h.s[to])); setRev((r) => r + 1); tick((n) => n + 1); };
  useEffect(() => { if (!unsaved) return; const f = (e: BeforeUnloadEvent) => { e.preventDefault(); }; window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [unsaved]);

  const setSections = (f: (a: Section[]) => Section[]) => setD((o) => ({ ...o, sections: f(o.sections) }));
  const updS = (id: string, p: Partial<Section>) => setSections((a) => a.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const mvS = (i: number, dd: number) => setSections((a) => { const b = [...a], j = i + dd; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j], b[i]]; return b; });
  const addS = (t: SectionType) => { const s = sectionDefault(t); setSections((a) => [...a, s]); setSel(s.id); setAdd(false); };
  const onTicker = useCallback((t: Draft["ticker"]) => setD((o) => (JSON.stringify(o.ticker) === JSON.stringify(t) ? o : { ...o, ticker: t })), []);
  const onHero = useCallback((h: Draft["hero"]) => setD((o) => (JSON.stringify(o.hero) === JSON.stringify(h) ? o : { ...o, hero: h })), []);
  const section = d.sections.find((s) => s.id === sel);
  const errs = useMemo(() => d.sections.flatMap((s) => [...(s.video && !youtubeEmbed(s.video) ? [`${s.name}: the video link is not a YouTube link`] : []), ...s.blocks.filter((b) => b.url && !safeUrl(b.url)).map(() => `${s.name}: a button link is not valid`)]), [d.sections]);
  const json = () => JSON.stringify(d);
  const saveDraft = () => { go(async () => { try { const r = await saveThemeDraft(json()); if (r.ok) { setDraftJ(cur); setNote({ t: "ok", m: "Draft saved. The public website is not changed yet." }); } else setNote({ t: "err", m: r.error ?? "Could not save" }); } catch { setNote({ t: "err", m: "Could not save. Please reload and sign in again." }); } }); };
  const publish = () => {
    if (errs.length) { setNote({ t: "err", m: "Fix this first: " + errs[0] }); return; }
    go(async () => { try { const r = await publishTheme(json()); if (r.ok) { setDraftJ(cur); setPubJ(cur); setNote({ t: "ok", m: "Published. The website shows it within a minute." }); } else setNote({ t: "err", m: r.error ?? "Could not publish" }); } catch { setNote({ t: "err", m: "Could not publish. Please reload and sign in again." }); } });
  };
  const h = hist.current;
  const items = [{ id: "ticker", name: "Announcement bar", sub: d.ticker.msgs.length + " message" + (d.ticker.msgs.length === 1 ? "" : "s") }, { id: "hero", name: "Hero banner", sub: d.hero.slides.length + " slide" + (d.hero.slides.length === 1 ? "" : "s") + (d.hero.on ? "" : " · off") }];

  return (
    <div className="te">
      <header className="te-top">
        <a className="te-back" href="/admin" onClick={(e) => { if (unsaved && !confirm("You have unsaved changes. Leave without saving?")) e.preventDefault(); }}>← Admin</a>
        <b className="te-title">Theme editor</b>
        <span className="te-seg" role="group" aria-label="Preview size">{(Object.keys(DEVICES) as Dev[]).map((k) => <button key={k} type="button" className={dev === k ? "on" : "sec"} aria-pressed={dev === k} onClick={() => setDev(k)}>{DEVICES[k][0]}</button>)}</span>
        <span className="te-sp" />
        <span className="te-state" role="status">{unsaved ? "● Unsaved changes" : unpublished ? "Draft saved, not published" : "Everything is published"}</span>
        <button type="button" className="sec" onClick={() => jump(h.i - 1)} disabled={h.i <= 0} title="Undo">↶ Undo</button>
        <button type="button" className="sec" onClick={() => jump(h.i + 1)} disabled={h.i >= h.s.length - 1} title="Redo">↷ Redo</button>
        <button type="button" className="sec" onClick={saveDraft} disabled={pending || !unsaved}>Save draft</button>
        <button type="button" onClick={publish} disabled={pending || (!unpublished && !unsaved)}>{pending ? "Working…" : "Publish"}</button>
        <a className="te-view sec" href="/" target="_blank" rel="noreferrer">Preview website ↗</a>
      </header>
      {note && <div className={"te-note " + note.t} role={note.t === "err" ? "alert" : "status"}>{note.m}<button type="button" aria-label="Dismiss" onClick={() => setNote(null)}>✕</button></div>}
      <div className="te-main">
        <aside className="te-left" aria-label="Sections">
          <small className="te-h">Top of the page</small>
          {items.map((it) => <button key={it.id} type="button" className={"te-item" + (sel === it.id ? " on" : "")} onClick={() => setSel(it.id)}><b>{it.name}</b><small>{it.sub}</small></button>)}
          <small className="te-h">Sections under the hero</small>
          {d.sections.map((s, i) => (
            <div key={s.id} className={"te-item sec-row" + (sel === s.id ? " on" : "") + (s.on ? "" : " off")} draggable onDragStart={() => setDragS(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragS === null || dragS === i) return; setSections((a) => { const b = [...a]; const [m] = b.splice(dragS, 1); b.splice(i, 0, m); return b; }); setDragS(null); }}>
              <span className="te-grip" aria-hidden="true">⋮⋮</span>
              <button type="button" className="te-pick" onClick={() => setSel(s.id)}><b>{s.name}</b><small>{SECTION_TYPES.find((t) => t.id === s.type)?.label}{s.on ? "" : " · hidden"}</small></button>
              <span className="te-acts">
                <button type="button" aria-label="Move up" onClick={() => mvS(i, -1)} disabled={i === 0}>↑</button><button type="button" aria-label="Move down" onClick={() => mvS(i, 1)} disabled={i === d.sections.length - 1}>↓</button>
                <button type="button" aria-label={s.on ? "Hide section" : "Show section"} onClick={() => updS(s.id, { on: !s.on })}>{s.on ? "👁" : "🚫"}</button>
                <button type="button" aria-label="Duplicate section" onClick={() => { const c = { ...s, id: uid(), name: s.name + " copy", blocks: s.blocks.map((b) => ({ ...b, id: uid() })) }; setSections((a) => { const b = [...a]; b.splice(i + 1, 0, c); return b; }); setSel(c.id); }}>⧉</button>
                <button type="button" aria-label="Delete section" onClick={() => { if (confirm(`Delete “${s.name}”?`)) { setSections((a) => a.filter((x) => x.id !== s.id)); setSel("hero"); } }}>✕</button>
              </span>
            </div>
          ))}
          {!d.sections.length && <p className="te-empty">No sections yet. Add one below.</p>}
          {d.sections.length < 20 && (add ? <div className="te-addlist">{SECTION_TYPES.map((t) => <button key={t.id} type="button" className="sec" onClick={() => addS(t.id)}>{t.label}</button>)}<button type="button" className="sec sm" onClick={() => setAdd(false)}>Cancel</button></div> : <button type="button" className="te-addbtn" onClick={() => setAdd(true)}>+ Add section</button>)}
          <small className="te-foot">Below these sections the website continues as before (aquarium, catalogue, reels, reviews…). Those are managed in their own admin pages.</small>
        </aside>
        <main className="te-mid" aria-label="Live preview">
          <div className="te-frame" style={{ width: DEVICES[dev][1] }}><iframe ref={frame} src={previewSrc} title="Website preview" /></div>
          {!ready && <p className="te-load">Loading preview…</p>}
        </main>
        <aside className="te-right" aria-label="Settings">
          <div hidden={sel !== "ticker"}><h2>Announcement bar</h2><TickerStyleForm key={"t" + rev} initial={d.ticker} announcement={announcement} embedded={onTicker} /></div>
          <div hidden={sel !== "hero"}><h2>Hero banner</h2><HeroForm key={"h" + rev} initial={d.hero} embedded={onHero} /></div>
          {section && <><h2>{section.name}</h2><SectionPanel key={section.id + rev} s={section} upd={(p) => updS(section.id, p)} sections={d.sections} products={products} cats={categories} onErr={(m) => setNote({ t: "err", m })} /></>}
        </aside>
      </div>
    </div>
  );
}

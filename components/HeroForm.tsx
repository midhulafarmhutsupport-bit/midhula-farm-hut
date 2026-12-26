"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { saveHero } from "@/app/admin/actions";
import HeroSlider from "./HeroSlider";
import { HERO_DEFAULT, heroImg, type Hero, type HeroSlide } from "@/lib/hero";
import { ctaDefault } from "@/lib/hero";
import HeroTexts from "./HeroTexts";
import HeroCtas, { ctaProblems } from "./HeroCtas";

const blank = (): HeroSlide => ({ img: "", mimg: "", pos: [50, 50], mpos: [50, 50], mfit: "cover", title: "", sub: "", tag: "", align: "left", overlay: 40, ovc: "#000000", v: "m", texts: [], btns: [ctaDefault("Shop now", "#shop"), { ...ctaDefault("Order on WhatsApp", "wa:"), bg: "#16a34a", fg: "#ffffff" }] });
type Errs = Record<string, string>;

function validate(h: Hero): Errs {
  const e: Errs = {};
  if (h.on && !h.slides.length) e.slides = "Add at least one slide, or switch the banner off.";
  h.slides.forEach((s, k) => {
    if (!s.img) e[`${k}.img`] = "Upload a desktop picture.";
    s.btns.forEach((c, j) => { const p = ctaProblems(c); if (p.length) e[`${k}.btn.${j}`] = p[0]; });
  });
  return e;
}

/** Click a picture to choose which part stays in view when it is cropped. */
function Focus({ src, pos, onPick, ratio, label }: { src: string; pos: [number, number]; onPick: (p: [number, number]) => void; ratio: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (cx: number, cy: number) => { const r = ref.current!.getBoundingClientRect(); onPick([Math.round(Math.max(0, Math.min(100, ((cx - r.left) / r.width) * 100))), Math.round(Math.max(0, Math.min(100, ((cy - r.top) / r.height) * 100)))]); };
  return (
    <div ref={ref} className="hf-focus" style={{ aspectRatio: ratio }} role="button" tabIndex={0} aria-label={`${label}: click to choose the part to keep in view`}
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); set(e.clientX, e.clientY); }} onPointerMove={(e) => { if (e.buttons) set(e.clientX, e.clientY); }}
      onKeyDown={(e) => { const d = e.shiftKey ? 10 : 2; const [x, y] = pos; if (e.key === "ArrowLeft") onPick([Math.max(0, x - d), y]); else if (e.key === "ArrowRight") onPick([Math.min(100, x + d), y]); else if (e.key === "ArrowUp") onPick([x, Math.max(0, y - d)]); else if (e.key === "ArrowDown") onPick([x, Math.min(100, y + d)]); else return; e.preventDefault(); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} style={{ objectPosition: `${pos[0]}% ${pos[1]}%` }} /><i style={{ left: `${pos[0]}%`, top: `${pos[1]}%` }} />
    </div>
  );
}

function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return <div className="hf-seg" role="radiogroup" aria-label={label}>{options.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{l}</button>)}</div>;
}

export default function HeroForm({ initial, embedded }: { initial: Hero; embedded?: (h: Hero) => void }) {
  const start0 = useMemo(() => ({ ...HERO_DEFAULT, ...initial }), [initial]);
  const [h, setH] = useState<Hero>(start0), [saved, setSaved] = useState<string>(JSON.stringify(start0));
  const [open, setOpen] = useState(0), [dev, setDev] = useState<"desktop" | "mobile">("desktop"), [pv, setPv] = useState(0);
  const [note, setNote] = useState<{ t: "ok" | "err"; m: string } | null>(null), [busy, setBusy] = useState(false), [del, setDel] = useState<number | null>(null), [tried, setTried] = useState(false), [pending, go] = useTransition();
  useEffect(() => { embedded?.(h); }, [h]); // eslint-disable-line react-hooks/exhaustive-deps
  const errs = useMemo(() => validate(h), [h]), dirty = JSON.stringify(h) !== saved, nErr = Object.keys(errs).length;
  useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => { e.preventDefault(); }; window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [dirty]);
  const upd = (k: number, p: Partial<HeroSlide>) => setH((o) => ({ ...o, slides: o.slides.map((s, j) => (j === k ? { ...s, ...p } : s)) }));
  const move = (k: number, d: number) => { setH((o) => { const a = [...o.slides], j = k + d; if (j < 0 || j >= a.length) return o; [a[k], a[j]] = [a[j], a[k]]; return { ...o, slides: a }; }); setOpen(k + d); setPv(k + d); };
  const err = (p: string) => (tried || errs[p]) && errs[p] ? <small className="hf-err" role="alert">{errs[p]}</small> : null;

  async function upload(k: number, field: "img" | "mimg", f?: File) {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setNote({ t: "err", m: "Please choose a JPG, PNG or WEBP picture." }); return; }
    if (f.size > 12 * 1024 * 1024) { setNote({ t: "err", m: "That picture is too big. Please use one under 12 MB." }); return; }
    setBusy(true); setNote({ t: "ok", m: "Uploading the picture…" });
    try {
      const bmp = await createImageBitmap(f), w = field === "img" ? 1920 : 1000, sc = Math.min(1, w / bmp.width);
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/webp", 0.85));
      const name = "hero-" + crypto.randomUUID().replace(/-/g, "") + ".webp";
      const { error } = await browserClient().storage.from("offer-images").upload(name, blob, { contentType: "image/webp" });
      if (error) throw error;
      upd(k, { [field]: name } as Partial<HeroSlide>); setNote({ t: "ok", m: "Picture ready. Press Save to publish." });
    } catch { setNote({ t: "err", m: "Could not upload the picture. Try another one." }); }
    setBusy(false);
  }
  const save = () => {
    setTried(true);
    if (nErr) { setNote({ t: "err", m: `Please fix ${nErr} thing${nErr > 1 ? "s" : ""} marked in red.` }); const first = document.querySelector(".hf-err"); first?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    go(async () => { try { const r = await saveHero(JSON.stringify(h)); if (r.ok) { setSaved(JSON.stringify(h)); setTried(false); setNote({ t: "ok", m: "Saved. The website shows it within a minute." }); } else setNote({ t: "err", m: r.error ?? "Could not save" }); } catch { setNote({ t: "err", m: "Could not save. Check your connection and try again." }); } });
  };

  return (
    <div className="hf">
      <section className="adm-card hf-prev" aria-label="Live preview" hidden={!!embedded}>
        <div className="hf-bar"><b>Live preview</b>
          <Seg<"desktop" | "mobile"> value={dev} onChange={setDev} label="Preview device" options={[["desktop", "Desktop"], ["mobile", "Mobile"]]} /></div>
        {h.slides.length ? (
          <>
            <div className={"hf-frame " + dev}><HeroSlider hero={{ ...h, on: true }} wa={() => "#"} onWa={() => {}} preview={{ device: dev, index: pv }} /></div>
            {h.slides.length > 1 && <div className="hf-tabs" role="tablist" aria-label="Preview slide">{h.slides.map((_, k) => <button type="button" key={k} role="tab" aria-selected={pv === k} className={pv === k ? "on" : ""} onClick={() => { setPv(k); setOpen(k); }}>Slide {k + 1}</button>)}</div>}
            <p className="adm-muted" style={{ margin: "8px 0 0" }}>{h.autoplay && h.slides.length > 1 ? `On the website the slides change every ${h.interval} seconds (${h.effect}).` : "Autoplay is off. Visitors use the arrows, dots or swipe."} Buttons do nothing here.</p>
          </>
        ) : <p className="adm-muted">Add a slide below to see the preview.</p>}
      </section>

      <section className="adm-card hf-set">
        <div className="hf-row"><label className="hf-switch"><input type="checkbox" checked={h.aquarium} onChange={(e) => setH({ ...h, aquarium: e.target.checked })} /><b>Show the live aquarium section on the website</b></label></div>
        <div className="hf-row"><label className="hf-switch"><input type="checkbox" checked={h.aqFirst} onChange={(e) => setH({ ...h, aqFirst: e.target.checked })} /><b>Show the aquarium above the hero banner</b></label><small className="adm-muted">Off: the hero banner is first and the aquarium is below it. On: the aquarium is first and the hero banner follows it.</small></div>
        <div className="hf-row"><label className="hf-switch"><input type="checkbox" checked={h.on} onChange={(e) => setH({ ...h, on: e.target.checked })} /><b>Show the hero banner on the website</b></label></div>
        {err("slides")}
        <div className="hf-grid2">
          <div><span className="hf-lbl">Animation</span><Seg value={h.effect} onChange={(v) => setH({ ...h, effect: v })} label="Animation" options={[["fade", "Fade"], ["slide", "Slide"], ["zoom", "Zoom"]]} /></div>
          <fieldset className="hf-cta" style={{ gridColumn: "1 / -1" }}>
            <legend>Buttons on phones <small>(computers are not changed)</small></legend>
            <div className="hc-grid">
              <label><span className="hf-lbl">Placement</span><select value={h.mcta.place} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, place: e.target.value as Hero["mcta"]["place"] } })}><option value="overlay">Inside the picture</option><option value="below">Below the picture</option></select></label>
              <label><span className="hf-lbl">Height in the picture</span><select value={h.mcta.vpos} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, vpos: e.target.value as Hero["mcta"]["vpos"] } })}><option value="b">Bottom</option><option value="m">Middle</option><option value="t">Top</option></select></label>
              <label><span className="hf-lbl">Layout</span><select value={h.mcta.dir} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, dir: e.target.value as Hero["mcta"]["dir"] } })}><option value="v">Stacked (one under another)</option><option value="h">Side by side</option></select></label>
              <label><span className="hf-lbl">Alignment</span><select value={h.mcta.align} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, align: e.target.value as Hero["mcta"]["align"] } })}><option value="center">Centre</option><option value="left">Left</option><option value="right">Right</option></select></label>
              <label><span className="hf-lbl">Shared button width {h.mcta.w ? h.mcta.w + "px" : "(automatic)"}</span><input type="range" min={0} max={360} step={10} value={h.mcta.w} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, w: Number(e.target.value) } })} /></label>
              <label><span className="hf-lbl">Gap between buttons {h.mcta.gap}px</span><input type="range" min={0} max={40} value={h.mcta.gap} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, gap: Number(e.target.value) } })} /></label>
              <label><span className="hf-lbl">Bottom space {h.mcta.bottom}px</span><input type="range" min={0} max={80} value={h.mcta.bottom} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, bottom: Number(e.target.value) } })} /></label>
              <label><span className="hf-lbl">Left / right space {h.mcta.padX}px</span><input type="range" min={0} max={48} value={h.mcta.padX} onChange={(e) => setH({ ...h, mcta: { ...h.mcta, padX: Number(e.target.value) } })} /></label>
            </div>
            <small className="adm-muted">Each button can have its own width on phones inside its settings. These settings change phones only.</small>
          </fieldset>
          <label><span className="hf-lbl">Exact height on computers {h.hpx ? h.hpx + "px" : "(uses size above)"}</span><input type="range" min={0} max={900} step={20} value={h.hpx} onChange={(e) => { const v = Number(e.target.value); setH({ ...h, hpx: v === 0 ? 0 : Math.max(200, v) }); }} /></label>
          <div><span className="hf-lbl">Banner height on phones</span><Seg value={h.mhpx ? "c" : h.mh} onChange={(v) => setH(v === "c" ? { ...h, mhpx: h.mhpx || 480 } : { ...h, mh: v, mhpx: 0 })} label="Phone banner height" options={[["auto", "Auto"], ["s", "Small"], ["m", "Medium"], ["l", "Large"], ["c", "Custom"]]} /></div>
          {h.mhpx > 0 && <label><span className="hf-lbl">Custom height on phones {h.mhpx}px</span><input type="range" min={160} max={700} step={10} value={h.mhpx} onChange={(e) => setH({ ...h, mhpx: Number(e.target.value) })} /></label>}
          <label hidden><span className="hf-lbl">Exact height on phones {h.mhpx ? h.mhpx + "px" : "(automatic)"}</span><input type="range" min={0} max={700} step={20} value={h.mhpx} onChange={(e) => { const v = Number(e.target.value); setH({ ...h, mhpx: v === 0 ? 0 : Math.max(160, v) }); }} /></label>
          <div><span className="hf-lbl">Banner height</span><Seg value={h.height} onChange={(v) => setH({ ...h, height: v })} label="Banner height" options={[["a", "Auto (follows the picture)"], ["s", "Small"], ["m", "Medium"], ["l", "Large"]]} /></div>
          <div><span className="hf-lbl">Banner width on computers and tablets</span><Seg value={h.w} onChange={(v) => setH({ ...h, w: v })} label="Banner width" options={[["full", "Full width"], ["content", "Content width"], ["custom", "Custom"]]} /></div>
          {h.w === "custom" && <label><span className="hf-lbl">Custom width {h.wpx}px</span><input type="range" min={700} max={1920} step={20} value={h.wpx} onChange={(e) => setH({ ...h, wpx: Number(e.target.value) })} /></label>}
        </div>
        <div className="hf-row"><label className="hf-switch"><input type="checkbox" checked={h.autoplay} onChange={(e) => setH({ ...h, autoplay: e.target.checked })} /><b>Autoplay</b></label></div>
        <label className={"hf-range" + (h.autoplay ? "" : " off")}><span className="hf-lbl">Time on each slide: <b>{h.interval} seconds</b></span><input type="range" min={3} max={15} value={h.interval} disabled={!h.autoplay} onChange={(e) => setH({ ...h, interval: Number(e.target.value) })} /></label>
        <div className="hf-row" style={{ gap: 22 }}>
          <label className="hf-switch"><input type="checkbox" checked={h.arrows} onChange={(e) => setH({ ...h, arrows: e.target.checked })} /><b>Arrows</b></label>
          <label className="hf-switch"><input type="checkbox" checked={h.dots} onChange={(e) => setH({ ...h, dots: e.target.checked })} /><b>Dots</b></label>
        </div>
      </section>

      <h2 className="hf-h2">Slides <small>{h.slides.length} of 6</small></h2>
      {h.slides.map((s, k) => {
        const isOpen = open === k, bad = Object.keys(errs).some((x) => x.startsWith(k + "."));
        return (
          <section className={"adm-card hf-slide" + (bad && tried ? " bad" : "")} key={k}>
            <div className="hf-head">
              <button type="button" className="hf-title" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? -1 : k); setPv(k); }}>
                <span className="hf-thumb">{s.img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={heroImg(s.img)} alt="" /> : <i>＋</i>}</span>
                <span><b>Slide {k + 1}</b><small>{s.title || "No heading"}</small></span>
              </button>
              <div className="hf-acts">
                <button type="button" className="sec" aria-label={`Move slide ${k + 1} up`} disabled={k === 0} onClick={() => move(k, -1)}>↑</button>
                <button type="button" className="sec" aria-label={`Move slide ${k + 1} down`} disabled={k === h.slides.length - 1} onClick={() => move(k, 1)}>↓</button>
                <button type="button" className="sec" aria-label={`Duplicate slide ${k + 1}`} disabled={h.slides.length >= 6} onClick={() => { setH((o) => { const a = [...o.slides]; a.splice(k + 1, 0, JSON.parse(JSON.stringify(s))); return { ...o, slides: a }; }); setOpen(k + 1); setPv(k + 1); }}>⧉</button>
                {del === k ? <><button type="button" className="danger" onClick={() => { setH((o) => ({ ...o, slides: o.slides.filter((_, j) => j !== k) })); setDel(null); setOpen(Math.max(0, k - 1)); setPv(Math.max(0, k - 1)); }}>Delete?</button><button type="button" className="sec" onClick={() => setDel(null)}>Keep</button></> : <button type="button" className="sec" aria-label={`Delete slide ${k + 1}`} onClick={() => setDel(k)}>🗑</button>}
              </div>
            </div>
            {isOpen && (
              <div className="hf-body">
                <div className="hf-grid2">
                  {([["img", "Desktop picture", "16 / 7", s.pos, "pos", "Wide picture, about 1920 × 800"], ["mimg", "Mobile picture (optional)", "4 / 5", s.mpos, "mpos", "Tall picture, about 1000 × 1250. Empty = use the desktop picture"]] as const).map(([f, label, ratio, pos, pk, hint]) => {
                    const file = s[f], src = file ? heroImg(file) : f === "mimg" && s.img ? heroImg(s.img) : "";
                    return (
                      <div key={f} className="hf-img">
                        <span className="hf-lbl">{label}</span>
                        {src ? <Focus src={src} pos={pos} ratio={ratio} label={label} onPick={(p) => upd(k, { [pk]: p } as Partial<HeroSlide>)} /> : <div className="hf-empty" style={{ aspectRatio: ratio }}>No picture</div>}
                        <small className="adm-muted">{file ? `Click the picture to choose the part that stays in view (${pos[0]}%, ${pos[1]}%).` : hint}</small>
                        <div className="hf-btnrow">
                          <label className="hf-file">{file ? "Replace" : "Upload"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => { upload(k, f, e.target.files?.[0]); e.target.value = ""; }} /></label>
                          {file && <button type="button" className="sec" onClick={() => upd(k, { [f]: "" } as Partial<HeroSlide>)}>Remove</button>}
                          {file && <button type="button" className="sec" onClick={() => upd(k, { [pk]: [50, 50] } as Partial<HeroSlide>)}>Centre</button>}
                        </div>
                        {f === "img" && err(`${k}.img`)}
                      </div>
                    );
                  })}
                </div>
                <div className="hf-fields"><label><span className="hf-lbl">Overlay colour</span><input type="color" value={s.ovc} onChange={(e) => upd(k, { ovc: e.target.value })} aria-label="Overlay colour" /></label><div><span className="hf-lbl">Text height</span><Seg value={s.v} onChange={(v) => upd(k, { v })} label="Text height" options={[["t", "Top"], ["m", "Middle"], ["b", "Bottom"]]} /></div></div>
                <div><span className="hf-lbl">Phone picture fit</span><Seg value={s.mfit} onChange={(v) => upd(k, { mfit: v })} label="Phone picture fit" options={[["cover", "Cover (fill, may crop)"], ["contain", "Contain (show all)"]]} /><small className="adm-muted">Phone picture: 4:5 portrait, about 1000 × 1250. The focus point above is only for phones; the computer picture has its own.</small></div>
                <label className="hf-range"><span className="hf-lbl">Overlay strength: <b>{s.overlay}%</b></span><input type="range" min={0} max={80} value={s.overlay} onChange={(e) => upd(k, { overlay: Number(e.target.value) })} /></label>
                <div className="hf-fields">
                  <label><span className="hf-lbl">Small label <em>{s.tag.length}/30</em></span><input value={s.tag} maxLength={30} onChange={(e) => upd(k, { tag: e.target.value })} placeholder="New arrivals" /></label>
                  <label><span className="hf-lbl">Heading <em>{s.title.length}/90</em></span><input value={s.title} maxLength={90} onChange={(e) => upd(k, { title: e.target.value })} placeholder="Healthy ornamental fish from our farm" /></label>
                  <label><span className="hf-lbl">Description <em>{s.sub.length}/200</em></span><textarea rows={3} value={s.sub} maxLength={200} onChange={(e) => upd(k, { sub: e.target.value })} /></label>
                  <div><span className="hf-lbl">Text alignment</span><Seg value={s.align} onChange={(v) => upd(k, { align: v })} label="Text alignment" options={[["left", "Left"], ["center", "Center"], ["right", "Right"]]} /></div>
                </div>
                <HeroTexts list={s.texts} onChange={(l) => upd(k, { texts: l })} />
                <HeroCtas list={s.btns} title={s.title} onChange={(l) => upd(k, { btns: l })} />
              </div>
            )}
          </section>
        );
      })}
      {h.slides.length < 6 && <button type="button" className="sec hf-add" onClick={() => { setH((o) => ({ ...o, slides: [...o.slides, blank()] })); setOpen(h.slides.length); setPv(h.slides.length); }}>＋ Add slide</button>}

      <div className="hf-save" hidden={!!embedded} role="region" aria-label="Save">
        <span className="hf-state" role="status" aria-live="polite">{note ? <span className={note.t}>{note.m}</span> : dirty ? <span className="warn">● Unsaved changes</span> : <span className="muted">All changes saved</span>}</span>
        <span className="hf-saveb">
          <button type="button" className="sec" disabled={!dirty || pending || busy} onClick={() => { setH(JSON.parse(saved)); setNote(null); setTried(false); setPv(0); }}>Discard</button>
          <button type="button" disabled={!dirty || pending || busy} onClick={save}>{pending ? "Saving…" : "Save banner"}</button>
        </span>
      </div>
    </div>
  );
}

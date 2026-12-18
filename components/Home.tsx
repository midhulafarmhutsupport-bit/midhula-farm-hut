"use client";
import { searchScore } from "@/lib/search";
import { useEffect, useMemo, useState, useRef } from "react";
import Tank from "./Tank";
import { TANKS } from "../lib/tanks";
import FishArt from "./FishArt";
import { slugify, type Category, type Product } from "@/lib/data";
import type { Photo } from "@/lib/photos";
import type { Settings } from "@/lib/settings";
import type { Review } from "@/lib/reviews";
import Reviews from "./Reviews";
import Inline from "./Inline";
import WhyIcon from "./WhyIcon";
import Ticker from "./Ticker";
import Offers from "./Offers";
import type { Offer } from "@/lib/offers";
import { careFor } from "@/lib/care";
import type { Blocks } from "@/lib/blocks";
import Reels, { type ReelView } from "./Reels";


const SETTINGS_FALLBACK = "Hi Midhula Farm Hut, I'm interested in: {product}{price}. Is it available?";
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN");

const AVAIL_TXT: Record<string, string> = { in_stock: "", few_left: "Few left", out_of_stock: "Sold out", coming_soon: "Coming soon" };
function Price({ p, show }: { p: Product; show: boolean }) {
  const tag = p.avail && p.avail !== "in_stock" ? <span className={"avail avail-" + p.avail}>{p.avail === "few_left" && p.left ? `Only ${p.left} left` : AVAIL_TXT[p.avail]}</span> : null;
  if (show && p.price) {
    if (p.offer && p.offer < p.price) return <span className="price"><s className="was">{rupee(p.price)}</s> {rupee(p.offer)}{tag}</span>;
    return <span className="price">{rupee(p.price)}{tag}</span>;
  }
  return <span className="price ask">{show ? "Ask price on WhatsApp" : "Price on enquiry"}{tag}</span>;
}
function Pic({ p, photos }: { p: Product; photos: Record<string, Photo> }) {
  const ph = photos[slugify(p.name)] ?? (p.mix ? photos[slugify(p.mix[0])] : undefined);
  // eslint-disable-next-line @next/next/no-img-element
  if (p.img) return <img src={p.img} alt={p.name} className="photo" loading="lazy" />;
  return ph ? <img src={ph.src} alt={p.name} className="photo" loading="lazy" decoding="async" style={ph.left ? { transform: "scaleX(-1)" } : undefined} /> : <FishArt art={p.art} />;
}

function Lightbox({ name, imgs, start, onClose }: { name: string; imgs: string[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const go = (d: number) => setI((x) => (x + d + imgs.length) % imgs.length);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={`${name} photos`} onClick={onClose}>
      <div className="lb-in" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgs[i]} alt={`${name}, photo ${i + 1} of ${imgs.length}`} />
        <div className="lb-bar"><b>{name}</b><span>{i + 1} / {imgs.length}</span></div>
        <button type="button" className="lb-x" onClick={onClose} aria-label="Close">&times;</button>
        <button type="button" className="lb-n lb-prev" onClick={() => go(-1)} aria-label="Previous photo">&lsaquo;</button>
        <button type="button" className="lb-n lb-next" onClick={() => go(1)} aria-label="Next photo">&rsaquo;</button>
      </div>
    </div>
  );
}


export default function Home({ offers = [], blocks, reels = [], rank = {}, products, categories, photos, settings, logo = "/logo.png", bg = null, gallery = {}, reviews = [], pages = [] }: { offers?: Offer[]; blocks: Blocks; reels?: ReelView[]; rank?: Record<string, number>; reviews?: Review[]; pages?: { slug: string; title: string }[]; products: Product[]; categories: Category[]; photos: Record<string, Photo>; settings: Settings; logo?: string; bg?: string | null; gallery?: Record<string, string[]> }) {
  const [lb, setLb] = useState<{ name: string; imgs: string[]; i: number } | null>(null);
  const PRODUCTS = products;
  const CATEGORIES = categories.filter((c) => products.some((p) => p.cat === c.key)); // empty types stay hidden
  const wa = (text: string) => `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`;
  // Photos uploaded in the admin panel come first, then the ones shipped with the site. A gallery needs 2 or more.
  const gal = (p: Product) => { const l = p.mix ? p.mix.map((n) => photos[slugify(n)]?.src).filter((x): x is string => !!x) : [...(p.imgs ?? []), ...(gallery[slugify(p.name)] ?? [])]; return l.length >= 2 ? l : undefined; };
  // WhatsApp links cannot attach a file, so the message carries a link to the product photo; WhatsApp shows it as a preview.
  const photoUrl = (p: Product) => { const k = slugify(p.name); const src = p.img ?? gallery[k]?.[0] ?? photos[k]?.src; return src ? (src.startsWith("http") ? src : origin + src) : ""; };
  const priceTxt = (p: Product) => (showP && (p.offer || p.price) ? " (" + rupee(p.offer && p.price && p.offer < p.price ? p.offer : p.price!) + ")" : "");
  const waItem = (p: Product) => {
    const photo = photoUrl(p) ? `\n\nPhoto: ${photoUrl(p)}` : "";
    if (p.avail === "out_of_stock") return wa(`Hi Midhula Farm Hut, when will ${p.name} be back in stock?` + photo);
    if (p.avail === "coming_soon") return wa(`Hi Midhula Farm Hut, please tell me when ${p.name} is available.` + photo);
    const t = settings.template.includes("{product}") ? settings.template : SETTINGS_FALLBACK;
    return wa(t.replace("{product}", p.name).replace("{price}", priceTxt(p)) + photo);
  };
  const orderLabel = (p: Product, short = false) => p.avail === "out_of_stock" ? "Ask when back" : p.avail === "coming_soon" ? "Ask about it" : short ? "Order" : settings.buttonText;
  // Record the tap so the owner sees it in the admin panel. sendBeacon never delays opening WhatsApp.
  const track = (p: Product | null, source: string) => { try { navigator.sendBeacon("/api/lead", new Blob([JSON.stringify({ slug: p?.slug ?? null, source })], { type: "application/json" })); } catch {} };
  const openGal = (p: Product, i = 0) => { const g = gal(p); if (g && g.length >= 2) setLb({ name: p.name, imgs: g, i }); };
  const showP = settings.showPrices && !settings.enquiryOnly;
  const [cat, setCat] = useState("Guppy");
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const [tankId, setTankId] = useState(TANKS[0].id);
  useEffect(() => { try { const v = localStorage.getItem("mfh-tank"); if (v && TANKS.some((t) => t.id === v)) setTankId(v); } catch {} }, []);
  const tankBg = (TANKS.find((t) => t.id === tankId) ?? TANKS[0]).src;
  const nextTank = () => { const i = TANKS.findIndex((t) => t.id === tankId); const n = TANKS[(i + 1) % TANKS.length]; setTankId(n.id); try { localStorage.setItem("mfh-tank", n.id); } catch {} };
  const [sel, setSel] = useState<Product>(PRODUCTS.find((p) => p.name === "Red tuxedo") ?? PRODUCTS[0]);
  const [single, setSingle] = useState(true);
  const [query, setQuery] = useState("");
  const [shopCat, setShopCat] = useState("All");
  const stage = useRef<HTMLElement>(null);

  const inCat = useMemo(() => PRODUCTS.filter((p) => p.cat === cat), [cat]);
  // In the whole-tank view show only fish that have real photos once there are enough of them, so photos and drawings do not mix.
  const photoFish = inCat.filter((p) => photos[slugify(p.name)]);
  // Whole Aquarium shows a few fish at a time: the most popular first (orders, likes, views), then the newest. "Next fish" shows the following group.
  const pool = photoFish.length >= 3 ? photoFish : inCat;
  const ranked = useMemo(() => pool.filter((p) => !p.mix).map((p, i) => ({ p, i, sc: rank[p.slug ?? slugify(p.name)] ?? 0 })).sort((a, b) => b.sc - a.sc || b.i - a.i).map((x) => x.p), [pool, rank]); // eslint-disable-line react-hooks/exhaustive-deps
  const [perView, setPerView] = useState(9), [wp, setWp] = useState(0);
  useEffect(() => { const f = () => setPerView(window.innerWidth < 700 ? 6 : 9); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const nPages = Math.max(1, Math.ceil(ranked.length / perView)), wpage = Math.min(wp, nPages - 1);
  useEffect(() => { setWp(0); }, [cat, single, perView]);
  const mixItems = sel.mix ? sel.mix.map((n) => products.find((x) => x.name === n)).filter((x): x is Product => !!x) : null;
  const tankItems = single ? (mixItems ?? [sel]) : ranked.slice(wpage * perView, wpage * perView + perView);
  const labelOf = (k: string) => (CATEGORIES.find((c) => c.key === k)?.label ?? k).toLowerCase();
  const matches = (p: Product) => searchScore(query, p.name, labelOf(p.cat)) > 0;
  const shop = useMemo(() => PRODUCTS.filter((p) => (shopCat === "All" || p.cat === shopCat) && matches(p)), [shopCat, query]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = useMemo(() => (query.trim() ? PRODUCTS.map((p) => [p, searchScore(query, p.name, labelOf(p.cat))] as const).filter(([, sc]) => sc > 0).sort((a, b) => b[1] - a[1]).map(([p]) => p) : []), [query]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sOpen, setSOpen] = useState(false);
  const noTank = sel.cat === "Food"; // fish food is not shown inside the aquarium

  // Anonymous statistics for the owner: fish opened, liked, time spent, searches that found nothing. No names or phone numbers.
  const evq = useRef<{ k: string; s?: string; t?: number; q?: string }[]>([]);
  const flush = () => { if (!evq.current.length) return; const events = evq.current.splice(0, 12); try { navigator.sendBeacon("/api/track", new Blob([JSON.stringify({ events })], { type: "application/json" })); } catch {} };
  const ev = (e: { k: string; s?: string; t?: number; q?: string }) => { evq.current.push(e); if (evq.current.length >= 8) flush(); };
  const cur = useRef<{ slug: string; t: number } | null>(null);
  const endView = () => { const c = cur.current; cur.current = null; if (c) { const sec = (Date.now() - c.t) / 1000; if (sec >= 2) ev({ k: "dwell", s: c.slug, t: Math.min(sec, 300) }); } };
  const firstSel = useRef(true), shownSlug = useRef<string | null>(null);
  const [liked, setLiked] = useState<string[]>([]);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("mfh-likes") || "[]"); if (Array.isArray(v)) setLiked(v.filter((x) => typeof x === "string").slice(0, 300)); } catch {} }, []);
  const toggleLike = (p: Product) => {
    const slug = p.slug ?? slugify(p.name), on = liked.includes(slug), next = on ? liked.filter((x) => x !== slug) : [...liked, slug];
    setLiked(next); try { localStorage.setItem("mfh-likes", JSON.stringify(next)); } catch {}
    ev({ k: on ? "unlike" : "like", s: slug });
  };
  useEffect(() => {
    if (firstSel.current) { firstSel.current = false; return; } // the fish shown when the page opens is not something the visitor chose
    const slug = sel.slug ?? slugify(sel.name);
    const t = setTimeout(() => { cur.current = { slug, t: Date.now() }; shownSlug.current = slug; ev({ k: "view", s: slug }); }, 1500);
    return () => { clearTimeout(t); endView(); };
  }, [sel.name]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const h = () => { if (document.visibilityState === "hidden") { endView(); flush(); } else if (shownSlug.current) cur.current = { slug: shownSlug.current, t: Date.now() }; };
    document.addEventListener("visibilitychange", h); window.addEventListener("pagehide", h);
    const iv = setInterval(flush, 15000);
    return () => { document.removeEventListener("visibilitychange", h); window.removeEventListener("pagehide", h); clearInterval(iv); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lastMiss = useRef("");
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3 || found.length) return;
    const t = setTimeout(() => { if (lastMiss.current !== q.toLowerCase()) { lastMiss.current = q.toLowerCase(); ev({ k: "nosearch", q }); } }, 1500);
    return () => clearTimeout(t);
  }, [query, found.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.key, PRODUCTS.filter((p) => p.cat === c.key).length])), [PRODUCTS, CATEGORIES]);

  // Bring the whole aquarium into view, just under the sticky header (so the header never covers the top of the tank).
  const showStage = () => {
    const el = stage.current; if (!el) return;
    const head = document.querySelector<HTMLElement>("header.nav")?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - head - 10), behavior: "smooth" });
  };
  const pick = (p: Product, scroll?: boolean) => { setSel(p); setCat(p.cat); setSingle(true); if (scroll) showStage(); };
  const step = (d: number) => { const i = inCat.findIndex((p) => p.name === sel.name); pick(inCat[(i + d + inCat.length) % inCat.length]); };
  const d = settings.whatsapp; const phoneTxt = d.startsWith("91") && d.length === 12 ? `+91 ${d.slice(2, 7)} ${d.slice(7)}` : "+" + d;
  const catLabel = CATEGORIES.find((c) => c.key === sel.cat)?.label;

  return (
    <>
      {settings.showTicker && (() => {
        const items = [...(settings.announcement ? [{ text: settings.announcement, href: wa("Hi Midhula Farm Hut") , external: true }] : []), ...offers.filter((o) => o.inTicker).map((o) => ({ text: o.ticker, href: settings.showOffers ? "#offers" : wa("Hi Midhula Farm Hut"), external: false }))];
        return <Ticker items={items} />;
      })()}
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="#top"><img src={logo} alt="Midhula Farm Hut logo" width={42} height={42} /><span><b>Midhula Farm Hut</b><small>Nooluvally, Thrissur</small></span></a>
          <nav aria-label="Main"><a href="#aquarium">Aquarium</a><a href="#shop">Catalogue</a>{settings.showOffers && offers.length > 0 && <a href="#offers" className="nav-offer">Offers</a>}<a href="#why">About</a>{settings.showReviews && <a href="#reviews">Reviews</a>}<a href="#order">How to order</a><a href="#contact">Contact</a></nav>
          <a className="btn btn-wa" href={wa("Hi Midhula Farm Hut, I'd like to know about your fish.")} target="_blank" rel="noreferrer" onClick={() => track(null, "nav")}>WhatsApp</a>
        </div>
        <div className="wrap topsearch" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSOpen(false); }}>
          <label className="ts-box"><span className="sr">Search fish, plants and food</span>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4" /></svg>
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setSOpen(true); }} onFocus={() => setSOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setSOpen(false); }} placeholder="Search fish, plants or food" enterKeyHint="search" autoComplete="off" />
            {query && <button type="button" className="ts-x" aria-label="Clear search" onClick={() => { setQuery(""); setSOpen(false); }}>&times;</button>}
          </label>
          {sOpen && query.trim() && (
            <div className="ts-res" role="listbox" aria-label="Search results">
              {found.slice(0, 7).map((p) => (
                <button key={p.name} type="button" role="option" aria-selected="false" className="ts-row" onClick={() => { pick(p, true); setSOpen(false); }}>
                  <span className="ts-pic"><Pic p={p} photos={photos} /></span>
                  <span><b>{p.name}</b><small>{CATEGORIES.find((c) => c.key === p.cat)?.label}</small></span>
                </button>
              ))}
              {!found.length && <p className="ts-none">Nothing found. Try another word, or ask us on WhatsApp.</p>}
              {found.length > 7 && <a className="ts-all" href="#shop" onClick={() => setSOpen(false)}>See all {found.length} results in the catalogue</a>}
            </div>
          )}
        </div>
      </header>

      <main id="top">
        <section className="hero" id="aquarium" ref={stage as any}>
          <div className="wrap">
            <div className="stage">
              {noTank ? (
                <div className="food-show">
                  <div className="food-pic"><Pic p={sel} photos={photos} /></div>
                </div>
              ) : (
              <div className="tank-wrap">
                <Tank items={tankItems} selectedName={mixItems ? "" : sel.name} single={single && !mixItems} onPick={(p) => pick(p)} photos={photos} bg={bg ? tankBg : null} />
                {TANKS.length > 1 && <button type="button" className="tank-change" onClick={nextTank} aria-label="Change aquarium background" title="Change tank"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 7h13l-3-3M20 17H7l3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
                <div className="tank-tools">
                  <div className="seg" role="group" aria-label="Aquarium view">
                    <button type="button" className={"tool" + (single ? " on" : "")} aria-pressed={single} onClick={() => setSingle(true)}><svg viewBox="0 0 32 20" width="22" height="14" aria-hidden="true"><path fill="currentColor" d="M2 10C7 2 16 1 22 8l8-6v16l-8-6C16 19 7 18 2 10z" /><circle cx="9" cy="8.5" r="1.4" fill="#0a0d13" /></svg>Single fish</button>
                    <button type="button" className={"tool" + (!single ? " on" : "")} aria-pressed={!single} onClick={() => setSingle(false)}><svg viewBox="0 0 40 28" width="26" height="18" aria-hidden="true"><g fill="currentColor"><path d="M2 8c4-5 10-5 14 0l5-3v10l-5-3C12 17 6 16 2 8z" /><path d="M18 20c3-4 8-4 11 0l4-2v8l-4-2c-3 3-8 3-11-4z" transform="translate(0 -2)" /><path d="M6 24c3-3 7-3 10 0l3-2v6l-3-1c-3 2-7 2-10-3z" transform="translate(0 -4)" /></g></svg>Whole aquarium</button>
                  </div>
                  {!single && nPages > 1 && <button type="button" className="tool next" onClick={() => setWp((wpage + 1) % nPages)} aria-label="Show the next group of fish">Next fish<span className="np">{wpage + 1}/{nPages}</span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
                </div>
              </div>
              )}
              <aside className="info" aria-live="polite">
                <div className="info-head">
                  <span className="chip-cat">{catLabel}</span>
                  <div className="pn" role="group" aria-label="Browse fish">
                    <button type="button" className="pn-b" onClick={() => step(-1)} aria-label="Previous fish"><svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path d="M8 2L4 6l4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><span>Previous</span></button>
                    <button type="button" className="pn-b" onClick={() => step(1)} aria-label="Next fish"><span>Next</span><svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
                  </div>
                </div>
                <div className="info-main">
                <h2>{sel.name}</h2>
                <Price p={sel} show={showP} />
                {gal(sel) && (
                  <div className="gal" aria-label={`${sel.name} photos`}>
                    {gal(sel).map((src, i) => (
                      <button key={src} type="button" className="gal-t" onClick={() => openGal(sel, i)} aria-label={`Open photo ${i + 1} of ${sel.name}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" loading="lazy" /></button>
                    ))}
                    <span className="gal-c">{gal(sel).length} photos</span>
                  </div>
                )}
                <div className="act-row"><a className="btn btn-main" target="_blank" rel="noreferrer" href={waItem(sel)} onClick={() => track(sel, "info")}>{orderLabel(sel)}</a><button type="button" className={"like" + (liked.includes(sel.slug ?? slugify(sel.name)) ? " on" : "")} aria-pressed={liked.includes(sel.slug ?? slugify(sel.name))} aria-label={liked.includes(sel.slug ?? slugify(sel.name)) ? "Remove like" : "Like this one"} onClick={() => toggleLike(sel)}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4 2.2h4C14.6 6.1 16 5 18 5c3.3 0 5.1 3.4 3.6 6.8C19.500 16.400 12 21 12 21z" fill="currentColor" /></svg></button></div>
                </div>
                <div className="info-side">
                <p className="note">{sel.desc || "Available at Midhula Farm Hut. Ask for current stock, size and delivery on WhatsApp."}</p>
                {(() => { const c = careFor(sel); return c ? (
                  <section className="about" aria-label={`About ${sel.name}`}>
                    <h3>{c.kind === "fish" ? "About this fish" : c.kind === "plant" ? "About this plant" : "About this food"}<span className={"lvl " + c.level.toLowerCase()}>{c.level === "Easy" ? "Easy to keep" : c.level === "Moderate" ? "Some experience" : "Experienced keepers"}</span></h3>
                    <dl className="about-top">{c.facts.slice(0, 6).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                    <details><summary>Full care guide</summary>
                      <dl className="about-all">{c.facts.slice(6).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                      {c.tips.length > 0 && <ul className="about-tips">{c.tips.map((t) => <li key={t}>{t}</li>)}</ul>}
                      <p className="about-note">This is a general guide for this type. Individual fish can differ. Not sure it suits your tank? Ask us on WhatsApp.</p>
                    </details>
                  </section>
                ) : null; })()}
                </div>
              </aside>
            </div>

            <div className="tabs" role="tablist" aria-label="Fish type">
              {CATEGORIES.map((c) => <button key={c.key} role="tab" aria-selected={cat === c.key} className={"tab" + (cat === c.key ? " on" : "")} onClick={() => { setCat(c.key); const f = PRODUCTS.find((p) => p.cat === c.key); if (f) { setSel(f); setSingle(true); } }}>{c.label}</button>)}
            </div>
            <div className="rail">
              {inCat.map((p) => (
                <button key={p.name} type="button" className={"thumb" + (p.name === sel.name ? " on" : "")} onClick={() => pick(p)} aria-label={`View ${p.name}`}>
                  <Pic p={p} photos={photos} /><span>{p.name}</span>
                </button>
              ))}
            </div>
            <div className="hero-intro">
              <h1>Pick a fish. <span className="grad">See it swim.</span></h1>
              <p className="lead">Choose any fish from our catalogue and watch it swim in its own tank. Like it? Order on WhatsApp in one tap.</p>
            </div>
          </div>
        </section>

        {settings.showOffers && <Offers offers={offers} label={settings.buttonText} onOrder={() => track(null, "card")} href={(o) => wa(`Hi Midhula Farm Hut, I'm interested in this offer: ${o.title}${o.price ? " (" + o.price + ")" : ""}.${o.waText ? " " + o.waText : ""} Is it available?`)} />}

        <section className="cats wrap" aria-labelledby="cats-h">
          <h2 id="cats-h">Shop by type</h2>
          <div className="cat-grid">
            {CATEGORIES.map((c) => {
              const rep = PRODUCTS.find((p) => p.cat === c.key);
              if (!rep) return null;
              return (
                <button key={c.key} type="button" className="cat-card" onClick={() => { setShopCat(c.key); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}>
                  <div className="cat-art"><Pic p={rep} photos={photos} /></div>
                  <b>{c.label}</b><small>{c.blurb} &middot; {counts[c.key]} items</small>
                </button>
              );
            })}
          </div>
        </section>

        {settings.showReels && <Reels reels={reels} find={(slug) => PRODUCTS.find((p) => (p.slug ?? slugify(p.name)) === slug)} orderHref={waItem} onOrder={(p) => track(p, "reel")} onSee={(p) => pick(p, true)} label={(p) => orderLabel(p, true)} askHref={wa} askLabel={settings.buttonText.length > 14 ? "Order" : settings.buttonText} />}

        <section className="shop wrap" id="shop" aria-labelledby="shop-h">
          <div className="sec-head">
            <div><h2 id="shop-h">Full catalogue</h2><p>{shop.length} items. Names and prices follow our WhatsApp catalogue.</p></div>
            <label className="search"><span className="sr">Search the catalogue</span><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search guppy, swordtail, plant" /></label>
          </div>
          <div className="chips">
            {["All", ...CATEGORIES.map((c) => c.key)].map((k) => <button key={k} type="button" className={"chip" + (shopCat === k ? " on" : "")} onClick={() => setShopCat(k)}>{k === "All" ? "All" : CATEGORIES.find((c) => c.key === k).label}</button>)}
          </div>
          <div className="grid">
            {shop.map((p) => (
              <article className="card" key={p.name}>
                <button type="button" className="card-art" onClick={() => pick(p, true)} aria-label={`See ${p.name} in the aquarium`}><Pic p={p} photos={photos} /></button>
                {gal(p) && <button type="button" className="card-photos" onClick={() => openGal(p)} aria-label={`View ${gal(p).length} photos of ${p.name}`}>{gal(p).length} photos</button>}
                <div className="card-body">
                  <h3>{p.name}</h3>
                  <Price p={p} show={showP} />
                  <div className="card-act">
                    <button type="button" className="btn btn-ghost sm" onClick={() => pick(p, true)}>{p.cat === "Food" ? "View" : "See it swim"}</button>
                    <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={waItem(p)} onClick={() => track(p, "card")}>{orderLabel(p, true)}</a>
                  </div>
                </div>
              </article>
            ))}
            {!shop.length && <p className="empty">Nothing matches that search. Try another word.</p>}
          </div>
        </section>

        {settings.showReviews && <Reviews reviews={reviews} />}

        {settings.showFollow && (
        <section className="follow wrap" aria-label="Midhula on social media">
          <div>
            <h2>Watch the farm</h2>
            <p>New batches, tank tours and farm life every week on Instagram and YouTube.</p>
            <a className="btn btn-main" href="https://www.instagram.com/midhula_farm_hut" target="_blank" rel="noreferrer">Follow @midhula_farm_hut</a>
          </div>
          <div className="nums"><div><b>28.7K</b><span>Instagram followers</span></div><div><b>75K</b><span>YouTube subscribers</span></div><div><b>1,561</b><span>Instagram posts</span></div></div>
        </section>
        )}

        {settings.showHow && (
        <section className="how wrap" id="order" aria-labelledby="how-h">
          <h2 id="how-h">How to order</h2>
          <ol>
            <li><b>Pick your fish</b><span>Browse the aquarium or the catalogue.</span></li>
            <li><b>Tap Order on WhatsApp</b><span>The fish name is already in the message.</span></li>
            <li><b>We confirm</b><span>Stock, size, packing and delivery, then you pay and we ship.</span></li>
          </ol>
        </section>
        )}

        {blocks.why.length > 0 && (
        <section className="why wrap" id="why" aria-labelledby="why-h">
          <div className="why-lay">
            <div className="why-intro">
              <span className="eyebrow">About the farm</span>
              <h2 id="why-h">Why choose <span className="grad">Midhula Farm Hut</span></h2>
              <p>A working fish farm in Thrissur, Kerala. We keep and sell these fish ourselves, and we tell you plainly what you will get.</p>
              <div className="why-stats"><div><b>{products.filter((x) => x.cat !== "Food" && x.cat !== "Plant").length}+</b><span>fish and shrimp types</span></div><div><b>{products.filter((x) => x.cat === "Plant").length}+</b><span>live plants</span></div></div>
              <div className="why-cta"><a className="btn btn-wa" href={wa("Hi Midhula Farm Hut, I'd like to know about your fish.")} target="_blank" rel="noreferrer" onClick={() => track(null, "why")}>Chat on WhatsApp</a><a className="btn btn-ghost" href="/p/about-us">Read our story</a></div>
            </div>
            <div className="why-grid">
              {blocks.why.map((w, i) => <div className="why-card" key={w.title}><span className="why-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span><i><WhyIcon name={w.icon} /></i><b>{w.title}</b><span><Inline text={w.text} /></span></div>)}
            </div>
          </div>
        </section>
        )}

        {blocks.good.length > 0 && (
        <section className="gd wrap" aria-labelledby="gd-h">
          <h2 id="gd-h">Good to know before you order</h2>
          <div className="gd-grid">
            {blocks.good.map((g) => <div className="gd-box" key={g.title}><h3>{g.title}</h3><ul>{g.items.map((x, i) => <li key={i}><Inline text={x} /></li>)}</ul></div>)}
          </div>
        </section>
        )}

        {blocks.faq.length > 0 && (
        <section className="faq wrap" id="faq" aria-labelledby="faq-h">
          <h2 id="faq-h">Questions people ask</h2>
          {blocks.faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p><Inline text={f.a} /></p></details>)}
        </section>
        )}
      </main>

      {lb && <Lightbox name={lb.name} imgs={lb.imgs} start={lb.i} onClose={() => setLb(null)} />}
      <footer id="contact">
        <div className="wrap foot">
          <div><div className="brand"><img src={logo} alt="" width={42} height={42} loading="lazy" /><span><b>Midhula Farm Hut</b><small>Nooluvally, Chembuchira post, Thrissur</small></span></div><p>Guppies, platies, swordtails, cichlids, shrimp, plants and food.</p></div>
          <div><h4>Contact</h4><ul><li>WhatsApp {phoneTxt}</li><li>midhulafarmhut@gmail.com</li><li><a href={wa("Hi Midhula Farm Hut")} target="_blank" rel="noreferrer" onClick={() => track(null, "footer")}>Message on WhatsApp</a></li></ul></div>
          <div><h4>Follow</h4><ul><li><a href="https://www.instagram.com/midhula_farm_hut" target="_blank" rel="noreferrer">Instagram</a></li><li>YouTube, 75K subscribers</li></ul></div>
        </div>
        <div className="wrap legal">{pages.length > 0 && <nav className="foot-links" aria-label="Pages">{pages.map((x) => <a key={x.slug} href={`/p/${x.slug}`}>{x.title}</a>)}</nav>}<p>&copy; Midhula Farm Hut &middot; All pictures on this website are AI-generated illustrations, not photos of the exact fish in stock. Ask us on WhatsApp for a real photo or video before you order.</p></div>
      </footer>
      {settings.floatingWhatsApp && <a className="fab" href={wa("Hi Midhula Farm Hut, I'd like to know about your fish.")} target="_blank" rel="noreferrer" onClick={() => track(null, "floating")} aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4z" /></svg></a>}
    </>
  );
}

"use client";
import { searchScore } from "@/lib/search";
import { useEffect, useMemo, useState, useRef } from "react";
import Tank from "./Tank";
import { TANKS } from "../lib/tanks";
import FishArt from "./FishArt";
import { slugify, type Category, type Product, type Variant } from "@/lib/data";
import type { Photo } from "@/lib/photos";
import type { Settings } from "@/lib/settings";
import type { Review } from "@/lib/reviews";
import Reviews from "./Reviews";
import Inline from "./Inline";
import SiteTheme from "./SiteTheme";
import ThemeToggle from "./ThemeToggle";
import Ticker from "./Ticker";
import { tickerMsgItems } from "@/lib/tickerStyle";
import { SocialTile, WaGlyph, WaTile } from "./SocialIcon";
import Footer from "./Footer";
import { SPEED } from "@/lib/aquarium";
import { SOCIAL_KEYS, SOCIAL_LABEL, SOCIAL_NOUN, SOCIAL_CTA } from "@/lib/socialCfg";
import HeroSlider from "./HeroSlider";
import Sections from "./Sections";
import type { Place } from "@/lib/sections";
import { SOCIAL } from "@/lib/social";
import Offers from "./Offers";
import { UpdatesSection, UpdateBanner, UpdatePopup } from "./Updates";
import type { PublicUpdate } from "@/lib/updateTypes";
import type { Offer } from "@/lib/offers";
import { chipParts } from "@/lib/offerTypes";
import { careFor } from "@/lib/care";
import { kindOf, isFish, VIEW_LABEL } from "@/lib/kind";
import ProductPreview from "./ProductPreview";
import type { Blocks } from "@/lib/blocks";
import { heading } from "@/lib/headings";
import { productAlt, productSlug } from "@/lib/seo";
import Reels, { type ReelView } from "./Reels";


const SETTINGS_FALLBACK = "Hi Midhula Farm Hut, I'm interested in: {product}{price}. Is it available?";
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN");

const AVAIL_TXT: Record<string, string> = { in_stock: "", few_left: "Few left", out_of_stock: "Sold out", coming_soon: "Coming soon" };
/** Whole-number percentage off when the owner set a fixed price and a lower offer price, else 0. */
const offPct = (p: Product) => (p.mode === "fixed" && p.price && p.offer && p.offer < p.price ? Math.max(1, Math.round((1 - p.offer / p.price) * 100)) : 0);
function Price({ p, show, v }: { p: Product; show: boolean; v?: Variant }) {
  const out = v?.avail === "out_of_stock";
  const tag = out ? <span className="avail avail-out_of_stock">Out of stock</span> : p.avail && p.avail !== "in_stock" ? <span className={"avail avail-" + p.avail}>{p.avail === "few_left" && p.left ? `Only ${p.left} left` : AVAIL_TXT[p.avail]}</span> : null;
  if (!show) return <span className="price ask">Price on enquiry{tag}</span>;
  if (p.mode === "variants" && p.variants?.length) {
    const prices = p.variants.map((x) => x.price).filter((x): x is number => !!x);
    if (v) return v.price ? <span className="price">{rupee(v.price)}{tag}</span> : <span className="price ask">Ask price on WhatsApp{tag}</span>;
    return prices.length ? <span className="price">From {rupee(Math.min(...prices))}{tag}</span> : <span className="price ask">Ask price on WhatsApp{tag}</span>;
  }
  if (p.mode === "fixed" && p.price) {
    if (p.offer && p.offer < p.price) return <span className="price"><s className="was">{rupee(p.price)}</s> <b className="now">{rupee(p.offer)}</b>{tag}</span>;
    return <span className="price">{rupee(p.price)}{tag}</span>;
  }
  return <span className="price ask">Ask price on WhatsApp{tag}</span>;
}
/** Male / Female / Pair style choice. Only shown when the owner set options for this product. */
const SOLD = { piece: ["piece", "pieces"], pair: ["pair", "pairs"], pack: ["pack", "packs"] } as const;
const soldText = (p: Product, n: number) => `${n} ${SOLD[p.sold!][n === 1 ? 0 : 1]}`;
/** "How many?" choice: quick numbers plus an optional box to type any number. */
function QtyPicker({ p, value, custom, onPick, onType }: { p: Product; value: number | "other"; custom: string; onPick: (v: number | "other") => void; onType: (t: string) => void }) {
  if (!p.sold) return null;
  const list = p.qtys?.length ? p.qtys : [1, 2, 5, 10];
  const bad = value === "other" && custom !== "" && !(Number.isInteger(+custom) && +custom >= 1 && +custom <= 999);
  return (
    <div className="qp" role="radiogroup" aria-label={`How many ${SOLD[p.sold][1]} of ${p.name}`}>
      <span className="qp-l">How many {SOLD[p.sold][1]}?</span>
      <div className="qp-row">
        {list.map((n) => <button key={n} type="button" role="radio" aria-checked={value === n} className={"qp-o" + (value === n ? " on" : "")} onClick={() => onPick(n)}>{n}</button>)}
        {p.qtyCustom !== false && <button type="button" role="radio" aria-checked={value === "other"} className={"qp-o" + (value === "other" ? " on" : "")} onClick={() => onPick("other")}>Other</button>}
        {value === "other" && <input className="qp-in" type="number" inputMode="numeric" min={1} max={999} step={1} value={custom} onChange={(e) => onType(e.target.value)} placeholder="No." aria-label="Type the number you want" aria-invalid={bad || undefined} autoFocus />}
      </div>
      {bad && <small className="qp-err" role="alert">Enter a whole number from 1 to 999.</small>}
    </div>
  );
}
function VariantPicker({ p, value, onChange }: { p: Product; value?: Variant; onChange: (name: string) => void }) {
  if (p.mode !== "variants" || !p.variants?.length) return null;
  return (
    <div className="vp" role="radiogroup" aria-label={`Choose an option for ${p.name}`}>
      {p.variants.map((x) => (
        <button key={x.name} type="button" role="radio" aria-checked={value?.name === x.name} className={"vp-o" + (value?.name === x.name ? " on" : "") + (x.avail === "out_of_stock" ? " out" : "")} onClick={() => onChange(x.name)}>
          <b>{x.name}</b><small>{x.avail === "out_of_stock" ? "Out of stock" : x.price ? rupee(x.price) : "Ask price"}</small>
        </button>
      ))}
    </div>
  );
}
/** Packshots of food and accessories have a black background, so their frame is black too instead of a dark box in a light card. */
// only the Artemia poster still has a dark picture of its own; the other food and accessory pictures are cut out and sit on the card colour
const darkPic = (p: Product) => /^\/food\/osi-artemia/.test(p.img ?? "");
// a picture that failed to load (a slow or dropped connection while many cards load at once) is asked for once more
const retry = (e: React.SyntheticEvent<HTMLImageElement>) => { const i = e.currentTarget; if (i.dataset.r) return; i.dataset.r = "1"; const u = i.src; setTimeout(() => { i.src = u + (u.includes("?") ? "&" : "?") + "r=1"; }, 1200); };
function Pic({ p, photos, eager }: { p: Product; photos: Record<string, Photo>; eager?: boolean }) {
  const ph = photos[p.slug ?? slugify(p.name)] ?? (p.mix ? photos[slugify(p.mix[0])] : undefined);
  // eslint-disable-next-line @next/next/no-img-element
  // when the admin made a cut-out for this fish it is shown on the card (no black photo background); the photo stays in the gallery
  if (p.img && !p.cutout) return <img src={p.img} alt={productAlt(p)} className="photo" loading={eager ? "eager" : "lazy"} decoding="async" onError={retry} />;
  return ph ? <img src={ph.src} alt={productAlt(p)} className="photo" loading={eager ? "eager" : "lazy"} decoding="async" onError={retry} style={ph.left ? { transform: "scaleX(-1)" } : undefined} /> : <FishArt art={p.art} />;
}

function Lightbox({ name, imgs, start, onClose }: { name: string; imgs: string[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start), [zoom, setZoom] = useState(false), tx = useRef<number | null>(null);
  const go = (d: number) => { setZoom(false); setI((x) => (x + d + imgs.length) % imgs.length); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, []);
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={`${name} photos`} onClick={onClose}>
      <div className="lb-in" onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => { tx.current = zoom ? null : e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (tx.current == null) return; const dx = e.changedTouches[0].clientX - tx.current; tx.current = null; if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={zoom ? "zoomed" : ""} src={imgs[i]} alt={`${name}, photo ${i + 1} of ${imgs.length}`} onClick={() => setZoom((z) => !z)} />
        <div className="lb-bar"><b>{name}</b><span>{i + 1} / {imgs.length} · tap the photo to zoom</span></div>
        <button type="button" className="lb-x" onClick={onClose} aria-label="Close">&times;</button>
        {imgs.length > 1 && <>
          <button type="button" className="lb-n lb-prev" onClick={() => go(-1)} aria-label="Previous photo">&lsaquo;</button>
          <button type="button" className="lb-n lb-next" onClick={() => go(1)} aria-label="Next photo">&rsaquo;</button>
          <div className="lb-strip">{imgs.map((src, k) => <button key={src} type="button" className={k === i ? "on" : ""} onClick={() => { setZoom(false); setI(k); }} aria-label={`Photo ${k + 1}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" loading="lazy" /></button>)}</div>
        </>}
      </div>
    </div>
  );
}

export default function Home({ updates = [], posts = [], offers = [], blocks, reels = [], rank = {}, products, categories, photos: photos0, settings, logo = "/logo.png", bg = null, gallery = {}, reviews = [], pages = [] }: { updates?: PublicUpdate[]; posts?: { slug: string; title: string; excerpt: string; cover: string | null; category: string; date: string; mins: number }[]; offers?: Offer[]; blocks: Blocks; reels?: ReelView[]; rank?: Record<string, number>; reviews?: Review[]; pages?: { slug: string; title: string }[]; products: Product[]; categories: Category[]; photos: Record<string, Photo>; settings: Settings; logo?: string; bg?: string | null; gallery?: Record<string, string[]> }) {
  const [lb, setLb] = useState<{ name: string; imgs: string[]; i: number } | null>(null);
  const PRODUCTS = products;
  const CATEGORIES = categories.filter((c) => products.some((p) => p.cat === c.key)); // empty types stay hidden
  const FISH_CATS = CATEGORIES.filter((c) => kindOf(c.key) === "fish"); // the aquarium only ever lists fish types
  const [prev, setPrev] = useState<Product | null>(null);
  const wa = (text: string) => `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`;
  // Photos uploaded in the admin panel come first, then the ones shipped with the site. A gallery needs 2 or more.
  const gal = (p: Product) => { const l = p.mix ? p.mix.map((n) => photos[slugify(n)]?.src).filter((x): x is string => !!x) : [...(p.imgs ?? []), ...(gallery[p.slug ?? slugify(p.name)] ?? [])]; return l.length >= 2 ? l : undefined; };
  // WhatsApp links cannot attach a file, so the message carries a link to the product photo; WhatsApp shows it as a preview.
  const photoUrl = (p: Product) => { const k = p.slug ?? slugify(p.name); const src = p.img ?? gallery[k]?.[0] ?? photos[k]?.src; return src ? (src.startsWith("http") ? src : origin + src) : ""; };
  const priceTxt = (p: Product) => (showP && (p.offer || p.price) ? " (" + rupee(p.offer && p.price && p.offer < p.price ? p.offer : p.price!) + ")" : "");
  const [vsel, setVsel] = useState<Record<string, string>>({});
  const [qsel, setQsel] = useState<Record<string, number | "other">>({}), [qcus, setQcus] = useState<Record<string, string>>({});
  const qtyOf = (p: Product): number | null => { if (!p.sold) return null; const v = qsel[p.name] ?? (p.qtys?.[0] ?? 1); if (v !== "other") return v; const n = Number(qcus[p.name]); return Number.isInteger(n) && n >= 1 && n <= 999 ? n : null; };
  const qtyPick = (p: Product) => <QtyPicker p={p} value={qsel[p.name] ?? (p.qtys?.[0] ?? 1)} custom={qcus[p.name] ?? ""} onPick={(v) => setQsel((m) => ({ ...m, [p.name]: v }))} onType={(t) => setQcus((m) => ({ ...m, [p.name]: t }))} />;
  const varOf = (p: Product): Variant | undefined => p.mode === "variants" && p.variants?.length ? (p.variants.find((x) => x.name === vsel[p.name]) ?? p.variants.find((x) => x.avail !== "out_of_stock") ?? p.variants[0]) : undefined;
  const waItem = (p: Product) => {
    const v = varOf(p);
    const q = qtyOf(p), photo = (p.pack && kindOf(p.cat) !== "food" ? `\n\nSize: ${p.pack}` : "") + (q ? `\n\nQuantity: ${soldText(p, q)}` : "") + (photoUrl(p) ? `\n\nPhoto: ${photoUrl(p)}` : "");
    if (p.avail === "out_of_stock") return wa(`Hi Midhula Farm Hut, when will ${p.name} be back in stock?` + photo);
    if (p.avail === "coming_soon") return wa(`Hi Midhula Farm Hut, please tell me when ${p.name} is available.` + photo);
    if (v) return v.avail === "out_of_stock" ? wa(`Hello, I am interested in ${p.name} – ${v.name}. When will it be available?` + photo) : wa(`Hello, I am interested in ${p.name} – ${v.name}. Please share availability and price.` + photo);
    const t = settings.template.includes("{product}") ? settings.template : SETTINGS_FALLBACK;
    return wa(t.replace("{product}", p.name).replace("{price}", priceTxt(p)) + photo);
  };
  const orderLabel = (p: Product, short = false) => p.avail === "out_of_stock" ? "Ask when back" : p.avail === "coming_soon" ? "Ask about it" : short ? "Order" : settings.buttonText;
  // Record the tap so the owner sees it in the admin panel. sendBeacon never delays opening WhatsApp.
  const track = (p: Product | null, source: string, offer?: Offer) => { try { navigator.sendBeacon("/api/lead", new Blob([JSON.stringify({ offer: offer?.id ?? null, slug: p ? (p.slug ?? slugify(p.name)) : null, source, variant: p ? varOf(p)?.name ?? null : null, page: window.location.pathname })], { type: "application/json" })); } catch {} };
  const openGal = (p: Product, i = 0) => { const g = cardImgs(p); if (g.length >= 2) setLb({ name: p.name, imgs: g, i }); };
  /** Every picture of a product, the main one first, no repeats. */
  const mainSrc = (p: Product) => p.img ?? (photos[p.slug ?? slugify(p.name)] ?? (p.mix ? photos[slugify(p.mix[0])] : undefined))?.src;
  const cardImgs = (p: Product): string[] => { const m = mainSrc(p); return [...new Set([...(m ? [m] : []), ...(gal(p) ?? [])])]; };
  const showP = settings.showPrices && !settings.enquiryOnly;
  const aq = settings.aquarium;
  // Featured fish: the ones the owner picked by name, then the first few of each group in the owner's "mix" (for example 2 guppies + 2 platies).
  const featured = useMemo(() => {
    const key = (p: Product) => p.slug ?? slugify(p.name);
    const out = aq.fish.map((s) => products.find((p) => key(p) === s)).filter((p): p is Product => !!p && isFish(p) && !p.mix && !p.cardOnly);
    const seen = new Set(out.map(key));
    for (const m of aq.mix) for (const p of products.filter((x) => isFish(x) && !x.mix && !x.cardOnly && x.cat === m.cat && !seen.has(key(x))).slice(0, m.n)) { out.push(p); seen.add(key(p)); }
    return out;
  }, [aq.fish, aq.mix, products]);
  const featKeys = useMemo(() => featured.map((p) => p.slug ?? slugify(p.name)), [featured]);
  const [custom, setCustom] = useState(aq.mix.length > 0 && featured.length > 1); // the opening tank is the owner's mix until the visitor picks a group
  const [cat, setCat] = useState(featured[0]?.cat ?? (aq.cat && PRODUCTS.some((p) => isFish(p) && p.cat === aq.cat) ? aq.cat : "Guppy"));
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const [tankId, setTankId] = useState(settings.tankBg ? "custom" : TANKS[0].id);
  useEffect(() => { try { const v = localStorage.getItem("mfh-tank"); if (v && (v === "custom" ? !!settings.tankBg : TANKS.some((t) => t.id === v))) setTankId(v); } catch {} }, [settings.tankBg]);
  const photos = useMemo(() => { const m = { ...photos0 }; for (const p of products) if (p.cutout) m[p.slug ?? slugify(p.name)] = { src: p.cutout, left: !!p.cutoutLeft }; return m; }, [photos0, products]);
  const tankList = useMemo(() => (settings.tankBg ? [{ id: "custom", name: "Farm tank", src: settings.tankBg }, ...settings.tankBgs.map((src, i) => ({ id: "extra" + i, name: "Farm tank " + (i + 2), src })), ...TANKS.filter((t) => t.src !== settings.tankBg)] : [...settings.tankBgs.map((src, i) => ({ id: "extra" + i, name: "Farm tank " + (i + 1), src })), ...TANKS]), [settings.tankBg, settings.tankBgs]);
  const tankBg = (tankList.find((t) => t.id === tankId) ?? tankList[0]).src;
  const nextTank = () => { const i = tankList.findIndex((t) => t.id === tankId); const n = tankList[(i + 1) % tankList.length]; setTankId(n.id); try { localStorage.setItem("mfh-tank", n.id); } catch {} };
  const [sel, setSel] = useState<Product>(featured[0] ?? (aq.cat ? PRODUCTS.find((p) => isFish(p) && !p.mix && p.cat === cat) : undefined) ?? PRODUCTS.find((p) => p.name === "Red tuxedo") ?? PRODUCTS[0]);
  const [single, setSingle] = useState(featured.length === 1 || (featured.length === 0 && !aq.cat));
  const [query, setQuery] = useState("");
  const [shopCat, setShopCat] = useState("All");
  const [sort, setSort] = useState<"new" | "pop" | "name" | "low" | "high">("new"), [view, setView] = useState<"grid" | "list">("grid"), [page, setPage] = useState(1), [cimg, setCimg] = useState<Record<string, number>>({});
  const PAGE = 12;
  useEffect(() => setPage(1), [query]);
  const stage = useRef<HTMLElement>(null);

  const inCat = useMemo(() => PRODUCTS.filter((p) => isFish(p) && p.cat === cat), [cat]); // eslint-disable-line react-hooks/exhaustive-deps
  // In the whole-tank view show only fish that have real photos once there are enough of them, so photos and drawings do not mix.
  const photoFish = inCat.filter((p) => photos[p.slug ?? slugify(p.name)]);
  // Whole Aquarium shows a few fish at a time: the most popular first (orders, likes, views), then the newest. "Next fish" shows the following group.
  const pool = custom ? featured : photoFish.length >= 3 ? photoFish : inCat;
  const ranked = useMemo(() => pool.filter((p) => !p.mix).map((p, i) => ({ p, i, sc: rank[p.slug ?? slugify(p.name)] ?? 0 })).sort((a, b) => { const fa = featKeys.indexOf(a.p.slug ?? slugify(a.p.name)), fb = featKeys.indexOf(b.p.slug ?? slugify(b.p.name)); if ((fa >= 0) !== (fb >= 0)) return fa >= 0 ? -1 : 1; if (fa >= 0 && fb >= 0) return fa - fb; return b.sc - a.sc || b.i - a.i; }).map((x) => x.p), [pool, rank, featKeys]); // eslint-disable-line react-hooks/exhaustive-deps
  const [perView, setPerView] = useState(9), [wp, setWp] = useState(0);
  useEffect(() => { const f = () => setPerView(aq.count || (window.innerWidth < 700 ? 6 : 9)); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [aq.count]);
  const nPages = Math.max(1, Math.ceil(ranked.length / perView)), wpage = Math.min(wp, nPages - 1);
  useEffect(() => { setWp(0); }, [cat, single, perView]);
  const mixItems = sel.mix ? sel.mix.map((n) => products.find((x) => x.name === n)).filter((x): x is Product => !!x && isFish(x)) : null;
  const tankItems = single ? (mixItems ?? [sel]) : ranked.slice(wpage * perView, wpage * perView + perView);
  const labelOf = (k: string) => (CATEGORIES.find((c) => c.key === k)?.label ?? k).toLowerCase();
  const matches = (p: Product) => searchScore(query, p.name, labelOf(p.cat)) > 0;
  const shopAll = useMemo(() => PRODUCTS.filter((p) => (shopCat === "All" || p.cat === shopCat) && matches(p)), [shopCat, query]); // eslint-disable-line react-hooks/exhaustive-deps
  const priceKey = (p: Product) => (p.mode === "fixed" && p.price ? (p.offer && p.offer < p.price ? p.offer : p.price) : p.mode === "variants" ? Math.min(...(p.variants ?? []).map((v) => v.price ?? Infinity)) : Infinity);
  const shop = useMemo(() => { const l = [...shopAll];
    // Newest: what you added last comes first (built-in products have no date, so they follow in their usual order).
    l.sort((a, b) => (b.added ?? "").localeCompare(a.added ?? ""));
    // Most enquired: real activity of the last 30 days (WhatsApp orders count most, then likes, then views); products nobody has touched stay in Newest order.
    if (sort === "pop") l.sort((a, b) => (rank[b.slug ?? slugify(b.name)] ?? 0) - (rank[a.slug ?? slugify(a.name)] ?? 0));
    if (sort === "name") l.sort((a, b) => a.name.localeCompare(b.name)); if (sort === "low") l.sort((a, b) => priceKey(a) - priceKey(b)); if (sort === "high") l.sort((a, b) => (priceKey(b) === Infinity ? -1 : priceKey(a) === Infinity ? 1 : priceKey(b) - priceKey(a))); return l; }, [shopAll, sort, rank]);
  const shopPages = Math.max(1, Math.ceil(shop.length / PAGE)), pg = Math.min(page, shopPages), shown = shop.slice((pg - 1) * PAGE, pg * PAGE);
  const goPage = (n: number) => { setPage(n); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); };
  const found = useMemo(() => (query.trim() ? PRODUCTS.map((p) => [p, searchScore(query, p.name, labelOf(p.cat))] as const).filter(([, sc]) => sc > 0).sort((a, b) => b[1] - a[1]).map(([p]) => p) : []), [query]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sOpen, setSOpen] = useState(false);
  const [menu, setMenu] = useState(false), [active, setActive] = useState(""), [scrolled, setScrolled] = useState(false), [faqOpen, setFaqOpen] = useState(0);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("main > section:not(.hero), footer .foot"));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add("rv"); io.observe(el); } });
    return () => io.disconnect();
  }, []);
  useEffect(() => { const f = () => setScrolled(window.scrollY > 8); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  // Phone menu: closes with Escape or when the screen gets wide. The link of the section on screen gets the green underline.
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); }, wide = () => { if (window.innerWidth > 980) setMenu(false); };
    window.addEventListener("keydown", esc); window.addEventListener("resize", wide);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("resize", wide); };
  }, []);
  useEffect(() => {
    const ids = ["aquarium", "shop", "offers", "why", "reviews", "order", "contact"], seen = new Map<string, number>();
    const els = ids.map((i) => document.getElementById(i)).filter((e): e is HTMLElement => !!e);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
      let best = "", r = 0; seen.forEach((v, k) => { if (v > r) { r = v; best = k; } });
      setActive(best);
    }, { rootMargin: "-120px 0px -45% 0px", threshold: [0, .1, .25, .5, .75, 1] });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [settings.showOffers, settings.showReviews, offers.length]);

  // Anonymous statistics for the owner: fish opened, liked, time spent, searches that found nothing. No names or phone numbers.
  const evq = useRef<{ k: string; s?: string; t?: number; q?: string }[]>([]);
  const flush = () => { if (!evq.current.length) return; const events = evq.current.splice(0, 12); try { navigator.sendBeacon("/api/track", new Blob([JSON.stringify({ events })], { type: "application/json" })); } catch {} };
  const ev = (e: { k: string; s?: string; t?: number; q?: string }) => { evq.current.push(e); if (evq.current.length >= 8) flush(); };
  const cur = useRef<{ slug: string; t: number } | null>(null);
  const endView = () => { const c = cur.current; cur.current = null; if (c) { const sec = (Date.now() - c.t) / 1000; if (sec >= 2) ev({ k: "dwell", s: c.slug, t: Math.min(sec, 300) }); } };
  const firstSel = useRef(true), shownSlug = useRef<string | null>(null);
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
    const head = document.querySelector<HTMLElement>(".sticky-top")?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - head - 10), behavior: "smooth" });
  };
  const viewLabel = (p: Product) => (kindOf(p.cat) === "fish" && (p.cardOnly || !settings.hero.aquarium) ? "View details" : VIEW_LABEL[kindOf(p.cat)]); // no aquarium on the page: fish open their details like plants
  const pick = (p: Product, scroll?: boolean) => { if (!isFish(p) || p.cardOnly || !settings.hero.aquarium) { setPrev(p); return; } /* plants, food and accessories never enter the aquarium */ setCustom(false); setSel(p); setCat(p.cat); setSingle(true); if (scroll) showStage(); };
  const step = (d: number) => { const i = inCat.findIndex((p) => p.name === sel.name); pick(inCat[(i + d + inCat.length) % inCat.length]); };
  const d = settings.whatsapp; const phoneTxt = d.startsWith("91") && d.length === 12 ? `+91 ${d.slice(2, 7)} ${d.slice(7)}` : "+" + d;
  const catLabel = CATEGORIES.find((c) => c.key === sel.cat)?.label;

  // New Arrivals (newest products the owner added) and Customer Favourites (products the owner picked). No sales data is claimed.
  const colCfg = settings.collections;
  const hd = (k: Parameters<typeof heading>[1]) => heading(settings.headings, k);
  const sx = (place: Place) => <Sections place={place} sections={settings.sections} wa={wa} products={products} categories={CATEGORIES} offers={offers} card={(p) => productCard(p, "")} onTap={() => track(null, "section")} />;
  const colAvail = (p: Product) => p.avail !== "out_of_stock" && p.avail !== "coming_soon";
  const favList = colCfg.favs.on ? colCfg.favs.slugs.map((sl) => products.find((p) => (p.slug ?? slugify(p.name)) === sl)).filter((p): p is Product => !!p && colAvail(p)).slice(0, colCfg.favs.limit) : [];
  const favKeys = new Set(favList.map((p) => p.slug ?? slugify(p.name)));
  const newList = colCfg.arrivals.on ? products.filter((p) => p.arrivalAt && isFish(p) && colAvail(p) && !favKeys.has(p.slug ?? slugify(p.name))).sort((a, b) => (b.arrivalAt! > a.arrivalAt! ? 1 : -1)).slice(0, colCfg.arrivals.limit) : [];
  const productCard = (p: Product, flag: string) => (
            <article className="card" key={(p.slug ?? p.name) + flag}>
              <div className={"card-media" + (darkPic(p) ? " dark" : "") + (settings.tankBgCards !== false && kindOf(p.cat) === "fish" && !darkPic(p) ? " tbg" : "")} style={settings.tankBgCards !== false && kindOf(p.cat) === "fish" ? ({ "--tbg": `url(${settings.cardBg || tankList[0].src})` } as React.CSSProperties) : undefined}>
                <button type="button" className="card-art" onClick={() => pick(p, true)} aria-label={`${viewLabel(p)}: ${p.name}`}><Pic p={p} photos={photos} /></button>
                {flag && <span className="card-flag">{flag}</span>}
                {showP && offPct(p) > 0 && <span className="card-off">{offPct(p)}% OFF</span>}
              </div>
              <div className="card-body">
                <h3 title={p.name}><a href={`/product/${productSlug(p)}`} onClick={(e) => { e.preventDefault(); pick(p, true); }}>{p.name}</a></h3>
                {p.pack && kindOf(p.cat) !== "food" && <span className="card-size">{p.pack}</span>}
                <div className="card-price"><Price p={p} show={showP} /></div>
                <div className="card-act">
                  <button type="button" className={"btn sm btn-" + kindOf(p.cat)} onClick={() => pick(p, true)}>{viewLabel(p)}</button>
                  <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={waItem(p)} onClick={() => track(p, "card")}><WaGlyph size={15} />{orderLabel(p, true)}</a>
                </div>
              </div>
            </article>
  );
  const collection = (which: "arrivals" | "favs") => {
    const c = colCfg[which], list = which === "arrivals" ? newList : favList;
    if (!c.on || !list.length) return null;
    const flag = which === "arrivals" ? "Just arrived" : "Favourite";
    return (
      <section className={"coll wrap coll-" + which} id={which === "arrivals" ? "new-arrivals" : "favourites"} aria-labelledby={"coll-" + which}>
        <div className="sec-head">
          <div><h2 id={"coll-" + which}>{c.title}</h2>{c.sub && <p>{c.sub}</p>}</div>
          {c.cta && <a className="btn sec sm" href={c.href} {...(c.href.startsWith("https://") ? { target: "_blank", rel: "noreferrer" } : {})}>{c.cta} &rarr;</a>}
        </div>
        <div className="grid">
          {list.map((p) => productCard(p, flag))}
        </div>
      </section>
    );
  };
  const tickerEl = settings.showTicker && (() => {
        const items = [...(settings.announcement ? [{ text: settings.announcement, href: wa("Hi Midhula Farm Hut") , external: true }] : []), ...tickerMsgItems(settings.tickerStyle.msgs, wa("Hi Midhula Farm Hut")), ...updates.filter((u) => u.placements.includes("bar")).map((u) => ({ text: u.title, href: `/updates/${u.slug}`, external: false })), ...offers.filter((o) => o.inTicker).map((o) => ({ look: o.tickLook, text: o.ticker, href: settings.showOffers ? `#offer-${o.id}` : wa("Hi Midhula Farm Hut"), external: false }))];
        return <Ticker items={items} look={settings.tickerStyle} live={offers.some((o) => o.inTicker) && (settings.liveStyle.where === "bar" || settings.liveStyle.where === "both") ? settings.liveStyle : null} />;
      })();
  return (
    <>
      <SiteTheme theme={settings.theme} />
      <a className="skip-link" href="#top">Skip to main content</a>
      {!settings.tickerStyle.sticky && tickerEl}
      <div className={"sticky-top" + (scrolled ? " scrolled" : "")}>
      {settings.tickerStyle.sticky && tickerEl}
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="#top"><img src={logo} alt="Midhula Farm Hut logo" width={42} height={42} /><span><b>Midhula Farm Hut</b><small>Nooluvally, Thrissur</small></span></a>
          <nav id="main-nav" aria-label="Main" className={menu ? "open" : ""} onClick={() => setMenu(false)}>
            {([...(settings.hero.aquarium ? [["aquarium", "Aquarium"]] : []), ["shop", "Catalogue"], ...(settings.showOffers && offers.length > 0 ? [["offers", "Offers"]] : []), ["why", "About"], ...(settings.showReviews ? [["reviews", "Reviews"]] : []), ["order", "How to order"], ["contact", "Contact"]] as string[][]).map(([id, label]) => <a key={id} href={"#" + id} aria-current={active === id ? "true" : undefined}>{label}{id === "offers" && settings.liveStyle.on !== false && <i className="nav-live" style={{ background: settings.liveStyle.color }}>LIVE</i>}</a>)}
          </nav>
          <ThemeToggle />
          <button type="button" className="nav-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="main-nav" onClick={() => setMenu((m) => !m)}><span /></button>
        </div>
        <div className="wrap topsearch" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSOpen(false); }}>
          <label className="ts-box"><span className="sr">Search fish, plants and food</span>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4" /></svg>
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setSOpen(true); }} onFocus={() => setSOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setSOpen(false); }} placeholder="Search fish, plants or food..." enterKeyHint="search" autoComplete="off" />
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
      </div>
      <UpdateBanner u={updates.find((u) => u.placements.includes("banner"))} />
      {!settings.hero.aqFirst && <>
      <HeroSlider hero={settings.hero} wa={wa} onWa={(t) => track(null, "hero")} />
      {sx("top")}
      </>}

      <main id="top">
        {settings.hero.aquarium && <section className="hero" id="aquarium" ref={stage as any}>
          <div className="wrap">
            <div className="stage">
              <div className="tank-wrap">
                <Tank items={tankItems} selectedName={mixItems ? "" : sel.name} single={single && !mixItems} onPick={(p) => pick(p)} photos={photos} bg={bg ? tankBg : null} speed={SPEED[aq.speed]} />
                {tankList.length > 1 && <button type="button" className="tank-change" onClick={nextTank} aria-label="Change aquarium background" title="Change tank"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 7h13l-3-3M20 17H7l3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
                <div className="tank-tools">
                  <div className="seg" role="group" aria-label="Aquarium view">
                    <button type="button" className={"tool" + (single ? " on" : "")} aria-pressed={single} onClick={() => setSingle(true)}><svg viewBox="0 0 32 20" width="22" height="14" aria-hidden="true"><path fill="currentColor" d="M2 10C7 2 16 1 22 8l8-6v16l-8-6C16 19 7 18 2 10z" /><circle cx="9" cy="8.5" r="1.4" fill="#0a0d13" /></svg>Single fish</button>
                    <button type="button" className={"tool" + (!single ? " on" : "")} aria-pressed={!single} onClick={() => setSingle(false)}><svg viewBox="0 0 40 28" width="26" height="18" aria-hidden="true"><g fill="currentColor"><path d="M2 8c4-5 10-5 14 0l5-3v10l-5-3C12 17 6 16 2 8z" /><path d="M18 20c3-4 8-4 11 0l4-2v8l-4-2c-3 3-8 3-11-4z" transform="translate(0 -2)" /><path d="M6 24c3-3 7-3 10 0l3-2v6l-3-1c-3 2-7 2-10-3z" transform="translate(0 -4)" /></g></svg>Whole aquarium</button>
                  </div>
                  {!single && nPages > 1 && <button type="button" className="tool next" onClick={() => setWp((wpage + 1) % nPages)} aria-label="Show the next group of fish">Next fish<span className="np">{wpage + 1}/{nPages}</span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
                </div>
              </div>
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
                <Price p={sel} show={showP} v={varOf(sel)} />
                <VariantPicker p={sel} value={varOf(sel)} onChange={(n) => setVsel((m) => ({ ...m, [sel.name]: n }))} />{qtyPick(sel)}
                {gal(sel) && (
                  <div className="gal" aria-label={`${sel.name} photos`}>
                    {gal(sel).map((src, i) => (
                      <button key={src} type="button" className="gal-t" onClick={() => openGal(sel, i)} aria-label={`Open photo ${i + 1} of ${sel.name}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" loading="lazy" /></button>
                    ))}
                  </div>
                )}
                <div className="act-row"><a className="btn btn-wa" target="_blank" rel="noreferrer" href={waItem(sel)} onClick={() => track(sel, "info")}>{orderLabel(sel)}</a></div>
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
              {FISH_CATS.map((c) => <button key={c.key} role="tab" aria-selected={!custom && cat === c.key} className={"tab" + (!custom && cat === c.key ? " on" : "")} onClick={() => { setCustom(false); setCat(c.key); const f = PRODUCTS.find((p) => isFish(p) && p.cat === c.key); if (f) { setSel(f); setSingle(true); } }}>{c.label}</button>)}
            </div>
            <div className="rail">
              {inCat.map((p) => (
                <button key={p.name} type="button" className={"thumb" + (p.name === sel.name ? " on" : "")} onClick={() => pick(p)} aria-label={`View ${p.name}`}>
                  <Pic p={p} photos={photos} /><span>{p.name}</span>
                </button>
              ))}
            </div>
            <div className="hero-intro">
              <h1><span className="sr-only">Midhula Farm Hut, ornamental fish farm in Thrissur, Kerala. </span>Pick a fish. <span className="grad">See it swim.</span></h1>
              <p className="lead">Choose any fish from our catalogue and watch it swim in its own tank. Like it? Order on WhatsApp in one tap.</p>
            </div>
          </div>
        </section>}
        {settings.hero.aqFirst && <>
        <HeroSlider hero={settings.hero} wa={wa} onWa={(t) => track(null, "hero")} />
        {sx("top")}
        </>}

        {settings.showOffers && !hd("offers").off && <Offers title={hd("offers").hideTitle ? "" : hd("offers").title} offers={offers} live={settings.liveStyle} onOpenFish={(o, only) => { const key = (p: Product) => p.slug ?? slugify(p.name); const names = only ? [only.trim().toLowerCase()] : o.chips.map((c) => chipParts(c).name.trim().toLowerCase()); const p = (only ? [] : o.slugs).map((sl) => products.find((x) => key(x) === sl)).find(Boolean) ?? names.map((n) => products.find((x) => x.name.trim().toLowerCase() === n)).find(Boolean); if (!p) return false; pick(p, true); return true; }} label={settings.buttonText} onOrder={(o) => track(null, "offer", o)}
          fishFor={(o) => o.slugs.map((sl) => products.find((p) => (p.slug ?? slugify(p.name)) === sl)).filter((p): p is Product => !!p).map((p) => ({ slug: p.slug ?? slugify(p.name), name: p.name }))}
          onFish={(sl) => { const p = products.find((x) => (x.slug ?? slugify(x.name)) === sl); if (p) pick(p, true); }}
          href={(o) => { const names = o.chips.length ? o.chips.map((c) => { const t = chipParts(c); return t.qty ? `${t.name} (${t.qty})` : t.name; }) : o.slugs.map((sl) => products.find((p) => (p.slug ?? slugify(p.name)) === sl)?.name).filter(Boolean); return wa(`Hello Midhula Farm Hut, I am interested in the ${o.title}.${names.length ? " Products: " + names.join(", ") + "." : ""}${o.price ? " Offer price: " + o.price + "." : ""}${o.waText ? " " + o.waText : ""} Please confirm availability and delivery details. Offer link: ${origin}/#offers`); }} />}
        {sx("offers")}
        <UpdatesSection items={updates.filter((u) => u.placements.includes("home")).slice(0, 4)} />

        {!hd("cats").off && (
        <section className="cats wrap" aria-labelledby="cats-h">
          {!hd("cats").hideTitle && <h2 id="cats-h">{hd("cats").title}</h2>}
          <div className="cat-grid">
            {CATEGORIES.map((c) => {
              const pickSlug = settings.aquarium.catPics?.[c.key], rep = (pickSlug && products.find((p) => (p.slug ?? slugify(p.name)) === pickSlug && p.cat === c.key)) || PRODUCTS.find((p) => p.cat === c.key && !darkPic(p)) || PRODUCTS.find((p) => p.cat === c.key);
              if (!rep) return null;
              return (
                <button key={c.key} type="button" className="cat-card" onClick={() => { setShopCat(c.key); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}>
                  <div className={"cat-art" + (darkPic(rep) ? " dark" : "")}><Pic p={rep} photos={photos} /></div>
                  <b>{c.label}</b><small>{c.blurb} &middot; {counts[c.key]} {counts[c.key] === 1 ? "item" : "items"}</small><span className="cat-go" aria-hidden="true">Explore &rarr;</span>
                </button>
              );
            })}
          </div>
        </section>
        )}

        {sx("cats")}
        {collection("arrivals")}
        {collection("favs")}
        {sx("coll")}
        {settings.showReels && <Reels reels={reels} find={(slug) => PRODUCTS.find((p) => (p.slug ?? slugify(p.name)) === slug)} onOrder={(p) => track(p, "reel")} onTap={() => track(null, "reel")} onSee={(p) => pick(p, true)} askHref={wa} askLabel={settings.buttonText.length > 14 ? "Order" : settings.buttonText} />}

        <section className="shop wrap" id="shop" aria-labelledby="shop-h">
          <div className="sec-head">
            <div>{!hd("shop").hideTitle && <h2 id="shop-h">{hd("shop").title}</h2>}<p>{shop.length} {shop.length === 1 ? "item" : "items"}. {hd("shop").sub}</p></div>
          </div>
          <div className="shop-bar">
            <label className="sel"><span className="sr">Category</span>
              <select value={shopCat} onChange={(e) => { setShopCat(e.target.value); setPage(1); }}><option value="All">All Categories</option>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
            <label className="sel"><span className="sr">Sort</span>
              <select value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(1); }}><option value="new">Sort: Newest</option><option value="pop">Most enquired</option><option value="name">Name: A to Z</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option></select></label>
            {(shopCat !== "All" || sort !== "new") && <button type="button" className="shop-clear" onClick={() => { setShopCat("All"); setSort("new"); setPage(1); }}>Clear filters</button>}
            <div className="vw" role="group" aria-label="Layout">
              <button type="button" className={view === "grid" ? "on" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")} aria-label="Grid view"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></svg></button>
              <button type="button" className={view === "list" ? "on" : ""} aria-pressed={view === "list"} onClick={() => setView("list")} aria-label="List view"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
            </div>
          </div>
          <div className={"grid" + (view === "list" ? " list" : "")}>
            {shown.map((p, idx) => {
              const imgs = cardImgs(p), ai = Math.min(cimg[p.name] ?? 0, Math.max(0, imgs.length - 1)), multi = imgs.length > 1;
              return (
              <article className="card" key={p.name}>
                <div className={"card-media" + (darkPic(p) ? " dark" : "") + (settings.tankBgCards !== false && kindOf(p.cat) === "fish" && !darkPic(p) ? " tbg" : "")} style={settings.tankBgCards !== false && kindOf(p.cat) === "fish" ? ({ "--tbg": `url(${settings.cardBg || tankList[0].src})` } as React.CSSProperties) : undefined}>
                  <button type="button" className="card-art" onClick={() => (multi ? openGal(p, ai) : pick(p, true))} aria-label={multi ? `Open ${imgs.length} photos of ${p.name}` : `${viewLabel(p)}: ${p.name}`}>
                    {ai === 0 || !multi ? <Pic p={p} photos={photos} eager={idx < 12} /> : /* eslint-disable-next-line @next/next/no-img-element */ <img className="photo" src={imgs[ai]} alt={`${p.name}, photo ${ai + 1}`} loading="lazy" decoding="async" onError={retry} />}
                  </button>
                  {showP && offPct(p) > 0 && <span className="card-off">{offPct(p)}% OFF</span>}
                </div>
                {multi && (
                  <div className="card-thumbs" role="group" aria-label={`Photos of ${p.name}`}>
                    {imgs.slice(0, 4).map((src, k) => (
                      <button key={src} type="button" className={k === ai ? "on" : ""} aria-pressed={k === ai} aria-label={`Show photo ${k + 1} of ${p.name}`} onClick={() => setCimg((m) => ({ ...m, [p.name]: k }))} onDoubleClick={() => openGal(p, k)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" loading="lazy" decoding="async" onError={retry} />
                        {k === 3 && imgs.length > 4 && <em onClick={(e) => { e.stopPropagation(); openGal(p, 3); }}>+{imgs.length - 4}</em>}
                      </button>
                    ))}
                  </div>
                )}
                <div className="card-body">
                  <h3 title={p.name}><a href={`/product/${productSlug(p)}`} onClick={(e) => { e.preventDefault(); pick(p, true); }}>{p.name}</a></h3>
                  {p.pack && kindOf(p.cat) !== "food" && <span className="card-size">{p.pack}</span>}
                  <div className="card-price"><Price p={p} show={showP} /></div>
                  {qtyPick(p)}
                  <div className="card-act">
                    <button type="button" className={"btn sm btn-" + kindOf(p.cat)} onClick={() => pick(p, true)}>{kindOf(p.cat) === "fish" && settings.hero.aquarium && <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 4.5v15L19 12z" fill="currentColor" /></svg>}{viewLabel(p)}</button>
                    <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={waItem(p)} onClick={() => track(p, "card")}><WaGlyph size={15} />{orderLabel(p, true)}</a>
                  </div>
                </div>
              </article>
              );
            })}
            {!shop.length && <p className="empty">Nothing matches that filter. <button type="button" className="shop-clear" onClick={() => { setShopCat("All"); setSort("new"); setPage(1); }}>Show everything</button></p>}
          </div>
          {shopPages > 1 && (
            <nav className="pager" aria-label="Catalogue pages">
              <button type="button" onClick={() => goPage(pg - 1)} disabled={pg === 1} aria-label="Previous page">&lsaquo;</button>
              {Array.from({ length: shopPages }, (_, k) => k + 1).filter((n) => n === 1 || n === shopPages || Math.abs(n - pg) <= 1).flatMap((n, k, arr) => (k && n - arr[k - 1] > 1 ? [<span key={"g" + n} aria-hidden="true">&hellip;</span>] : []).concat(<button key={n} type="button" className={n === pg ? "on" : ""} aria-current={n === pg ? "page" : undefined} onClick={() => goPage(n)}>{n}</button>))}
              <button type="button" onClick={() => goPage(pg + 1)} disabled={pg === shopPages} aria-label="Next page">&rsaquo;</button>
            </nav>
          )}
        </section>
        {sx("shop")}

        {settings.showReviews && !hd("reviews").off && <Reviews reviews={reviews} title={hd("reviews").hideTitle ? "" : hd("reviews").title} />}
        {sx("reviews")}

        {settings.showFollow && !hd("follow").off && (SOCIAL_KEYS.some((k) => settings.social[k].url) || (settings.social.group.on && !!settings.social.group.url)) && (
        <section className="follow wrap" aria-labelledby="follow-h">
          <div className="fw-head">{!hd("follow").hideTitle && <h2 id="follow-h">{hd("follow").title}</h2>}<p>New batches, tank tours and farm life, shared by the farm on {SOCIAL_KEYS.filter((k) => settings.social[k].url).map((k) => SOCIAL_LABEL[k]).reduce((t, n, i, a) => (i === 0 ? n : i === a.length - 1 ? `${t} and ${n}` : `${t}, ${n}`), "")}.</p></div>
          <div className="fw-grid">
            {SOCIAL_KEYS.filter((k) => settings.social[k].url).map((k) => (
              <div className={`fw-card fw-${k}`} key={k}>
                <span className="fw-ic"><SocialTile name={k} size={52} /></span>
                {settings.social[k].count ? <b>{settings.social[k].count}</b> : <b className="fw-name">{SOCIAL_LABEL[k]}</b>}
                <span>{settings.social[k].count ? `${SOCIAL_LABEL[k]} ${SOCIAL_NOUN[k]}` : "Follow the farm"}</span>
                <a className="btn fw-btn" href={settings.social[k].url} target="_blank" rel="noreferrer">{SOCIAL_CTA[k]}</a>
              </div>
            ))}
            {settings.social.group.on && settings.social.group.url && (
              <div className="fw-card fw-whatsapp"><span className="fw-ic"><WaTile size={52} /></span><b className="fw-name">WhatsApp</b><span>Join the farm&apos;s group</span><a className="btn fw-btn btn-wa" href={settings.social.group.url} target="_blank" rel="noreferrer" onClick={() => track(null, "group")}>Join WhatsApp group</a></div>
            )}
          </div>
        </section>
        )}

        {settings.showHow && !hd("how").off && (
        <section className="how wrap" id="order" aria-labelledby="how-h">
          {!hd("how").hideTitle && <h2 id="how-h">{hd("how").title}</h2>}
          <ol>
            <li><i className="how-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg></i><b>Pick your fish</b><span>Browse the aquarium or the catalogue.</span></li>
            <li><i className="how-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3 21l1.5-5.5A8.5 8.5 0 1 1 21 12z" /></svg></i><b>Tap Order on WhatsApp</b><span>The fish name is already in the message.</span></li>
            <li><i className="how-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></i><b>We confirm</b><span>Stock, size, packing and delivery.</span></li>
            <li><i className="how-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></svg></i><b>You pay, we ship</b><span>Once you pay, we send your order.</span></li>
          </ol>
        </section>
        )}

        {blocks.why.length > 0 && !hd("why").off && (
        <section className="why wrap" id="why" aria-labelledby="why-h">
          <div className="why-lay">
            {!hd("why").hideTitle && <h2 id="why-h">{hd("why").title === "Why Midhula Farm Hut" ? <>Why <em>Midhula Farm Hut</em></> : hd("why").title}</h2>}
            <ol className="why-list">
              {blocks.why.map((w, i) => <li key={w.title}><span className="why-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span><b>{w.title}</b><p><Inline text={w.text} /></p></li>)}
            </ol>
          </div>
        </section>
        )}

        {blocks.good.length > 0 && !hd("gd").off && (
        <section className="gd wrap" aria-labelledby="gd-h">
          {!hd("gd").hideTitle && <h2 id="gd-h">{hd("gd").title}</h2>}
          <div className="gd-grid">
            {blocks.good.map((g) => <div className="gd-box" key={g.title}><h3>{g.title}</h3><ul>{g.items.map((x, i) => <li key={i}><Inline text={x} /></li>)}</ul></div>)}
          </div>
        </section>
        )}

        {settings.showBlog && !hd("blog").off && posts.length > 0 && (
        <section className="blog-sec wrap" id="blog" aria-labelledby="blog-h">
          <div className="sec-head"><div>{!hd("blog").hideTitle && <h2 id="blog-h">{hd("blog").title}</h2>}<p>{hd("blog").sub}</p></div><a className="btn btn-ghost sm" href="/blog">All posts</a></div>
          <div className="blog-grid">
            {posts.map((p) => (
              <a key={p.slug} className="blog-card" href={`/blog/${p.slug}`}>
                <span className="blog-img">{p.cover ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.cover} alt="" loading="lazy" /> : null}</span>
                <span className="blog-body">
                  {p.category && <small className="blog-cat">{p.category}</small>}
                  <b>{p.title}</b>
                  {p.excerpt && <span className="blog-ex">{p.excerpt}</span>}
                  <small className="blog-meta">{p.date} · {p.mins} min read</small>
                  <span className="blog-more">Read more &rarr;</span>
                </span>
              </a>
            ))}
          </div>
        </section>
        )}

        {blocks.faq.length > 0 && !hd("faq").off && (
        <section className="faq wrap" id="faq" aria-labelledby="faq-h">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: blocks.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }).replace(/</g, "\\u003c") }} />
          <div className="faq-head">{!hd("faq").hideTitle && <h2 id="faq-h">{hd("faq").title}</h2>}<p>{hd("faq").sub}</p></div>
          <div className="faq-list">
            {blocks.faq.map((f, i) => (
              <div key={f.q} className={"faq-item" + (faqOpen === i ? " open" : "")}>
                <h3><button type="button" id={`faq-b${i}`} aria-expanded={faqOpen === i} aria-controls={`faq-p${i}`} onClick={() => setFaqOpen(faqOpen === i ? -1 : i)}><span>{f.q}</span><i aria-hidden="true" /></button></h3>
                <div className="faq-a" id={`faq-p${i}`} role="region" aria-labelledby={`faq-b${i}`}><div><p><Inline text={f.a} /></p></div></div>
              </div>
            ))}
          </div>
        </section>
        )}
        {sx("end")}
      </main>

      {prev && (() => { const k = prev.slug ?? slugify(prev.name), imgs = Array.from(new Set([...(prev.imgs ?? []), ...(prev.img ? [prev.img] : []), ...(gallery[k] ?? []), ...(photos[k] ? [photos[k].src] : [])])); const c = careFor(prev);
        return <ProductPreview p={prev} images={imgs} price={<><Price p={prev} show={showP} v={varOf(prev)} /><VariantPicker p={prev} value={varOf(prev)} onChange={(n) => setVsel((m) => ({ ...m, [prev.name]: n }))} />{qtyPick(prev)}</>} avail={prev.avail === "out_of_stock" ? "Out of stock" : prev.avail === "coming_soon" ? "Coming soon" : prev.avail === "few_left" ? (prev.left ? `Only ${prev.left} left` : "Few left") : "In stock"} orderHref={waItem(prev)} orderLabel={orderLabel(prev)} onOrder={() => track(prev, "preview")} onClose={() => setPrev(null)} facts={c ? (c.facts as [string, string][]) : []} level={c?.level} tips={c?.tips} related={PRODUCTS.filter((x) => x.cat === prev.cat && x.name !== prev.name && !x.mix).slice(0, 4).map((x) => x.name)} onRelated={(n) => { const x = PRODUCTS.find((y) => y.name === n); if (x) setPrev(x); }} note={(() => { const n = updates.find((u) => u.placements.includes("product") && u.productSlug === (prev.slug ?? slugify(prev.name))); return n ? "News: " + n.title : undefined; })()} />; })()}
      <UpdatePopup u={updates.find((u) => u.placements.includes("popup"))} />
      {lb && <Lightbox name={lb.name} imgs={lb.imgs} start={lb.i} onClose={() => setLb(null)} />}
      <Footer logo={logo} social={settings.social} phoneTxt={phoneTxt} waHref={wa("Hi Midhula Farm Hut")} onWa={() => track(null, "footer")}
        explore={[...(settings.hero.aquarium ? [{ href: "#aquarium", label: "Aquarium" }] : []), { href: "#shop", label: "Catalogue" }, ...(settings.showOffers && offers.length > 0 ? [{ href: "#offers", label: "Offers" }] : []), { href: "#why", label: "About" }, ...(settings.showReviews ? [{ href: "#reviews", label: "Reviews" }] : []), { href: "#order", label: "How to order" }, ...(settings.showBlog && posts.length > 0 ? [{ href: "/blog", label: "Blog" }] : [])]}
        policies={pages.map((x) => ({ href: `/p/${x.slug}`, label: x.title }))} />
      {settings.floatingWhatsApp && <a className="fab" href={wa("Hi Midhula Farm Hut, I'd like to know about your fish.")} target="_blank" rel="noreferrer" onClick={() => track(null, "floating")} aria-label="Chat on WhatsApp"><WaGlyph size={28} /></a>}
    </>
  );
}

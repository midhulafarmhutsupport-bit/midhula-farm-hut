"use client";
import { useEffect, useMemo, useState, useRef } from "react";
import Tank from "./Tank";
import FishArt from "./FishArt";
import { CATEGORIES, PRODUCTS, WHATSAPP, slugify, type Product } from "@/lib/data";
import type { Photo } from "@/lib/photos";
import type { Settings } from "@/lib/settings";


const wa = (text: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN");

function Price({ p, show }: { p: Product; show: boolean }) {
  if (show && p.price) return <span className="price">{rupee(p.price)}</span>;
  return <span className="price ask">{show ? "Ask price on WhatsApp" : "Price on enquiry"}</span>;
}
function Pic({ p, photos }: { p: Product; photos: Record<string, Photo> }) {
  const ph = photos[slugify(p.name)];
  // eslint-disable-next-line @next/next/no-img-element
  return ph ? <img src={ph.src} alt={p.name} className="photo" style={ph.left ? { transform: "scaleX(-1)" } : undefined} /> : <FishArt art={p.art} />;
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


function ProductModal({ bg, p, photos, imgs, showP, more, onPick, onSwim, onClose }: { bg?: string | null; p: Product; photos: Record<string, Photo>; imgs?: string[]; showP: boolean; more: Product[]; onPick: (p: Product) => void; onSwim: (p: Product) => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => { setI(0); }, [p.name]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  const cat = CATEGORIES.find((c) => c.key === p.cat);
  const hasPhoto = !!photos[slugify(p.name)];
  return (
    <div className="pm" role="dialog" aria-modal="true" aria-label={p.name} onClick={onClose} style={{ ["--tankbg" as any]: bg ? `url("${bg}")` : "none" }}>
      <div className="pm-in" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lb-x" onClick={onClose} aria-label="Close">&times;</button>
        <div className="pm-top">
          <div className="pm-media">
            <div className="pm-art">{imgs && imgs.length ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgs[i]} alt={`${p.name}, photo ${i + 1}`} className="pm-photo" /> : <Pic p={p} photos={photos} />}</div>
            {imgs && imgs.length > 1 && <div className="gal">{imgs.map((src, k) => <button key={src} type="button" className={"gal-t" + (k === i ? " on" : "")} onClick={() => setI(k)} aria-label={`Photo ${k + 1}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" /></button>)}</div>}
          </div>
          <div className="pm-info">
            <span className="chip-cat">{cat?.label}</span>
            <h2>{p.name}</h2>
            <Price p={p} show={showP} />
            <dl className="specs">
              <dt>Collection</dt><dd>{cat?.label}</dd>
              <dt>Availability</dt><dd>Ask for current stock</dd>
              <dt>Packing</dt><dd>Oxygen-packed for transit</dd>
              <dt>Delivery</dt><dd>Confirmed on WhatsApp</dd>
              <dt>Picture</dt><dd>{hasPhoto ? "Real photo from our farm" : "Illustration, exact fish may differ"}</dd>
            </dl>
            <a className="btn btn-wa" target="_blank" rel="noreferrer" href={wa(`Hi Midhula Farm Hut, I'm interested in: ${p.name}. Is it available?`)}>Enquire on WhatsApp</a>
            <button type="button" className="btn btn-ghost" onClick={() => onSwim(p)}>See it swim in the aquarium</button>
          </div>
        </div>
        {more.length > 0 && (
          <div className="pm-more"><h3>More products</h3>
            <div className="pm-row">{more.map((m) => <button key={m.name} type="button" className="pm-m" onClick={() => onPick(m)}><span className="pm-ma"><Pic p={m} photos={photos} /></span><span>{m.name}</span></button>)}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Home({ photos, settings, logo = "/logo.png", bg = null, gallery = {} }: { photos: Record<string, Photo>; settings: Settings; logo?: string; bg?: string | null; gallery?: Record<string, string[]> }) {
  const [lb, setLb] = useState<{ name: string; imgs: string[]; i: number } | null>(null);
  const gal = (p: Product) => gallery[slugify(p.name)];
  const openGal = (p: Product, i = 0) => { const g = gal(p); if (g && g.length >= 2) setLb({ name: p.name, imgs: g, i }); };
  const showP = settings.showPrices && !settings.enquiryOnly;
  const [cat, setCat] = useState("Guppy");
  const [sel, setSel] = useState<Product>(PRODUCTS.find((p) => p.name === "Red tuxedo")!);
  const [single, setSingle] = useState(true);
  const [query, setQuery] = useState("");
  const [shopCat, setShopCat] = useState("All");
  const [sort, setSort] = useState("featured");
  const [prod, setProd] = useState<Product | null>(null);
  const stage = useRef<HTMLElement>(null);

  const inCat = useMemo(() => PRODUCTS.filter((p) => p.cat === cat), [cat]);
  // In the whole-tank view show only fish that have real photos once there are enough of them, so photos and drawings do not mix.
  const photoFish = inCat.filter((p) => photos[slugify(p.name)]);
  const tankItems = single ? [sel] : photoFish.length >= 3 ? photoFish.slice(0, 12) : inCat.slice(0, 12);
  const shop = useMemo(() => {
    const l = PRODUCTS.filter((p) => (shopCat === "All" || p.cat === shopCat) && (!query.trim() || p.name.toLowerCase().includes(query.trim().toLowerCase())));
    const hasPh = (p: Product) => (photos[slugify(p.name)] ? 1 : 0) + (gallery[slugify(p.name)] ? 1 : 0);
    if (sort === "az") return [...l].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") return [...l].sort((a, b) => b.name.localeCompare(a.name));
    if (sort === "photos") return [...l].sort((a, b) => hasPh(b) - hasPh(a));
    return l;
  }, [shopCat, query, sort, photos, gallery]);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.key, PRODUCTS.filter((p) => p.cat === c.key).length])), []);

  const pick = (p: Product, scroll?: boolean) => { setSel(p); setCat(p.cat); setSingle(true); if (scroll) stage.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const step = (d: number) => { const i = inCat.findIndex((p) => p.name === sel.name); pick(inCat[(i + d + inCat.length) % inCat.length]); };
  const catLabel = CATEGORIES.find((c) => c.key === sel.cat)?.label;

  return (
    <>
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="#top"><img src={logo} alt="Midhula Farm Hut logo" width={42} height={42} /><span><b>Midhula Farm Hut</b><small>Nooluvally, Thrissur</small></span></a>
          <nav aria-label="Main"><a href="#cats">Shop Collections</a><a href="#story">Our Story</a><a href="#aquarium">Aquarium</a></nav>
          <a className="btn btn-wa" href={wa("Hi Midhula Farm Hut, I'd like to know about your fish.")} target="_blank" rel="noreferrer">Order on WhatsApp</a>
        </div>
      </header>

      <main id="top">
        <section className="hero" id="aquarium" ref={stage as any}>
          <div className="wrap">
            <p className="eyebrow">Fish farm &middot; Thrissur, Kerala</p>
            <h1>Pick a fish.<br /><span className="grad">See it swim.</span></h1>
            <p className="lead">Choose any fish from our catalogue and watch it swim in its own tank. Like it? Order on WhatsApp in one tap.</p>

            <div className="stage">
              <div className="tank-wrap">
                <Tank items={tankItems} selectedName={sel.name} single={single} onPick={(p) => pick(p)} photos={photos} bg={bg} />
                <div className="tank-tools">
                  <button type="button" className={"tool" + (single ? " on" : "")} onClick={() => setSingle(true)}><svg viewBox="0 0 32 20" width="22" height="14" aria-hidden="true"><path fill="currentColor" d="M2 10C7 2 16 1 22 8l8-6v16l-8-6C16 19 7 18 2 10z" /></svg>One Fish</button>
                  <button type="button" className={"tool" + (!single ? " on" : "")} onClick={() => setSingle(false)}><svg viewBox="0 0 40 28" width="26" height="18" aria-hidden="true"><g fill="currentColor"><path d="M2 8c4-5 10-5 14 0l5-3v10l-5-3C12 17 6 16 2 8z" /><path d="M18 20c3-4 8-4 11 0l4-2v8l-4-2c-3 3-8 3-11-4z" transform="translate(0 -2)" /><path d="M6 24c3-3 7-3 10 0l3-2v6l-3-1c-3 2-7 2-10-3z" transform="translate(0 -4)" /></g></svg>Whole Aquarium</button>
                </div>
              </div>
              <aside className="info" aria-live="polite">
                <span className="chip-cat">{catLabel}</span>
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
                <p className="note">Available at Midhula Farm Hut. Ask for current stock, size and delivery on WhatsApp.</p>
                <a className="btn btn-main" target="_blank" rel="noreferrer" href={wa(`Hi Midhula Farm Hut, I'm interested in: ${sel.name}${showP && sel.price ? " (" + rupee(sel.price) + ")" : ""}. Is it available?`)}>Order on WhatsApp</a>
                <div className="pn"><button type="button" className="btn btn-ghost" onClick={() => step(-1)}>&larr; Previous</button><button type="button" className="btn btn-ghost" onClick={() => step(1)}>Next &rarr;</button></div>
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
          </div>
        </section>

        <section className="cats wrap" id="cats" aria-labelledby="cats-h">
          <h2 id="cats-h">Shop Collections</h2>
          <p className="sec-sub">Pick a collection to see every fish, plant and product in it.</p>
          <div className="cat-grid">
            {CATEGORIES.map((c) => {
              const rep = PRODUCTS.find((p) => p.cat === c.key);
              return (
                <button key={c.key} type="button" className="cat-card" onClick={() => { setShopCat(c.key); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}>
                  <div className="cat-art"><Pic p={rep} photos={photos} /></div>
                  <b>{c.label}</b><small>{counts[c.key]} products</small>
                </button>
              );
            })}
          </div>
        </section>

        <section className="shop wrap" id="shop" aria-labelledby="shop-h">
          <div className="sec-head">
            <div><h2 id="shop-h">{shopCat === "All" ? "All Collections" : CATEGORIES.find((c) => c.key === shopCat)!.label}</h2><p>{shop.length} products</p></div>
            <div className="tools-r">
              <label className="search"><span className="sr">Search products</span><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search guppy, platy, plant" /></label>
              <label className="sort"><span>Sort</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Featured</option><option value="az">Name A to Z</option><option value="za">Name Z to A</option><option value="photos">Real photos first</option></select></label>
            </div>
          </div>
          <div className="chips">
            {["All", ...CATEGORIES.map((c) => c.key)].map((k) => <button key={k} type="button" className={"chip" + (shopCat === k ? " on" : "")} onClick={() => setShopCat(k)}>{k === "All" ? "All" : CATEGORIES.find((c) => c.key === k).label}</button>)}
          </div>
          <div className="grid" style={{ ["--tankbg" as any]: bg ? `url("${bg}")` : "none" }}>
            {shop.map((p) => (
              <article className="card" key={p.name}>
                <button type="button" className="card-art" onClick={() => setProd(p)} aria-label={`View ${p.name}`}><Pic p={p} photos={photos} /></button>
                {gal(p) && <span className="card-photos">{gal(p).length} photos</span>}
                <div className="card-body">
                  <h3>{p.name}</h3>
                  <Price p={p} show={showP} />
                  <a className="btn btn-wa sm" target="_blank" rel="noreferrer" href={wa(`Hi Midhula Farm Hut, I'm interested in: ${p.name}. Is it available?`)}>Enquire on WhatsApp</a>
                </div>
              </article>
            ))}
            {!shop.length && <p className="empty">Nothing matches that search. Try another word.</p>}
          </div>
        </section>

        <section className="story wrap" id="story" aria-labelledby="story-h">
          <h2 id="story-h">Our Story</h2>
          <p>Midhula Farm Hut is a family fish farm at Nooluvally, Chembuchira, Thrissur. We breed guppies, platies, swordtails and cichlids, and keep shrimp, plants and food for your tank. Every fish is raised on the farm and packed to order.</p>
          <p>Tell us what you like on WhatsApp. We will confirm stock, size and delivery, and send a short video of the fish before you pay.</p>
        </section>

        <section className="follow wrap" aria-label="Midhula on social media">
          <div>
            <h2>Watch the farm</h2>
            <p>New batches, tank tours and farm life every week on Instagram and YouTube.</p>
            <a className="btn btn-main" href="https://www.instagram.com/midhula_farm_hut" target="_blank" rel="noreferrer">Follow @midhula_farm_hut</a>
          </div>
          <div className="nums"><div><b>28.7K</b><span>Instagram followers</span></div><div><b>75K</b><span>YouTube subscribers</span></div><div><b>1,561</b><span>Instagram posts</span></div></div>
        </section>

        <section className="how wrap" id="order" aria-labelledby="how-h">
          <h2 id="how-h">How to order</h2>
          <ol>
            <li><b>Pick your fish</b><span>Browse the aquarium or the catalogue.</span></li>
            <li><b>Tap Order on WhatsApp</b><span>The fish name is already in the message.</span></li>
            <li><b>We confirm</b><span>Stock, size, packing and delivery, then you pay and we ship.</span></li>
          </ol>
        </section>
      </main>

      {prod && <ProductModal bg={bg} p={prod} photos={photos} imgs={gallery[slugify(prod.name)]} showP={showP} more={PRODUCTS.filter((x) => x.cat === prod.cat && x.name !== prod.name).slice(0, 8)} onPick={setProd} onSwim={(p) => { setProd(null); pick(p, true); }} onClose={() => setProd(null)} />}
      {lb && <Lightbox name={lb.name} imgs={lb.imgs} start={lb.i} onClose={() => setLb(null)} />}
      <footer id="contact">
        <div className="wrap foot">
          <div><div className="brand"><img src={logo} alt="" width={42} height={42} /><span><b>Midhula Farm Hut</b><small>Nooluvally, Chembuchira post, Thrissur</small></span></div><p>Guppies, platies, swordtails, cichlids, shrimp, plants and food.</p></div>
          <div><h4>Contact</h4><ul><li>WhatsApp +91 81291 20437</li><li>midhulafarmhut@gmail.com</li><li><a href={wa("Hi Midhula Farm Hut")} target="_blank" rel="noreferrer">Message on WhatsApp</a></li></ul></div>
          <div><h4>Follow</h4><ul><li><a href="https://www.instagram.com/midhula_farm_hut" target="_blank" rel="noreferrer">Instagram</a></li><li>YouTube, 75K subscribers</li></ul></div>
        </div>
        <div className="wrap legal">&copy; Midhula Farm Hut &middot; Where a photo is not shown yet, the picture is an AI-assisted illustration, not the exact fish.</div>
      </footer>
      {settings.floatingWhatsApp && <a className="fab" href={wa("Hi Midhula Farm Hut, I'd like to know about your fish.")} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4z" /></svg></a>}
    </>
  );
}

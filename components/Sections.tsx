"use client";
import type { CSSProperties } from "react";
import { secImg, youtubeEmbed, type Block, type Section } from "@/lib/sections";
import { slugify, type Category, type Product } from "@/lib/data";
import type { Offer } from "@/lib/offers";
import { WaGlyph } from "./SocialIcon";

type Ctx = { wa: (t: string) => string; products: Product[]; categories: Category[]; offers: Offer[]; preview?: boolean; onTap?: () => void };
const slugOf = (p: Product) => p.slug ?? slugify(p.name);

function Btn({ b, c }: { b: Block; c: Ctx }) {
  if (!b.label || !b.url) return null;
  const wa = b.url.startsWith("wa:"), href = c.preview ? "#" : wa ? c.wa(b.url.slice(3)) : b.url, ext = wa || b.newTab || /^https:/.test(b.url);
  return <a className={"sx-btn " + b.style} href={href} {...(ext && !c.preview ? { target: "_blank", rel: "noreferrer" } : {})} onClick={(e) => { if (c.preview) e.preventDefault(); else if (wa) c.onTap?.(); }}>{wa && <WaGlyph size={16} />}{b.label}</a>;
}
const Head = ({ s }: { s: Section }) => (s.title || s.sub ? <div className="sx-head">{s.title && <h2>{s.title}</h2>}{s.sub && <p>{s.sub}</p>}</div> : null);

function Body({ s, c }: { s: Section; c: Ctx }) {
  switch (s.type) {
    case "image-text": return (
      <div className={"sx-it" + (s.imgRight ? " rev" : "")}>
        {s.img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={secImg(s.img)} alt={s.title} loading="lazy" /> : <div className="sx-ph">Add an image</div>}
        <div><Head s={s} />{s.blocks.filter((b) => b.text).map((b) => <p key={b.id}>{b.text}</p>)}<div className="sx-btns">{s.blocks.map((b) => <Btn key={b.id} b={b} c={c} />)}</div></div>
      </div>);
    case "gallery": return <><Head s={s} /><div className="sx-gal">{s.blocks.filter((b) => b.img).map((b) => <figure key={b.id}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={secImg(b.img)} alt={b.title} loading="lazy" />{b.title && <figcaption>{b.title}</figcaption>}</figure>)}{!s.blocks.some((b) => b.img) && <div className="sx-ph">Add images</div>}</div></>;
    case "categories": {
      const pick = s.blocks.length ? s.blocks.map((b) => c.categories.find((x) => x.key === b.slug)).filter(Boolean) as Category[] : c.categories.slice(0, 8);
      return <><Head s={s} /><div className="sx-cats">{pick.map((k) => <a key={k.key} href={c.preview ? "#" : "#shop"} onClick={(e) => c.preview && e.preventDefault()}>{k.label}</a>)}</div></>;
    }
    case "featured": {
      const list = s.blocks.map((b) => c.products.find((p) => slugOf(p) === b.slug)).filter(Boolean) as Product[];
      return <><Head s={s} /><div className="sx-feat">{list.map((p) => <a key={p.name} href={c.preview ? "#" : "#shop"} onClick={(e) => c.preview && e.preventDefault()}><b>{p.name}</b><small>{p.cat}</small></a>)}{!list.length && <div className="sx-ph">Choose products</div>}</div></>;
    }
    case "offers": return <><Head s={s} /><div className="sx-offers">{c.offers.slice(0, 4).map((o) => <a key={o.id} href={c.preview ? "#" : `/offers/${o.id}`} onClick={(e) => c.preview && e.preventDefault()}><b>{o.title}</b></a>)}{!c.offers.length && <div className="sx-ph">No live offers right now</div>}</div><div className="sx-btns"><a className="sx-btn outline" href={c.preview ? "#" : "/offers"}>See all offers</a></div></>;
    case "video": { const e = youtubeEmbed(s.video); return <><Head s={s} />{e ? <div className="sx-vid"><iframe src={e} title={s.title || "Video"} loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div> : <div className="sx-ph">Paste a YouTube link</div>}</>; }
    case "text": return <><Head s={s} />{s.blocks.map((b) => <div key={b.id} className="sx-p">{b.title && <h3>{b.title}</h3>}{b.text && <p>{b.text}</p>}</div>)}</>;
    case "features": return <><Head s={s} /><div className="sx-fe">{s.blocks.map((b) => <div key={b.id}>{b.icon && <span aria-hidden="true">{b.icon}</span>}<b>{b.title || "Feature"}</b>{b.text && <p>{b.text}</p>}</div>)}</div></>;
    case "banner": return <div className="sx-bn"><Head s={s} /><div className="sx-btns">{s.blocks.map((b) => <Btn key={b.id} b={b} c={c} />)}</div></div>;
  }
}

/** Optional sections placed right under the hero banner. They are built in Admin → Theme editor. */
export default function Sections({ sections, ...c }: { sections: Section[] } & Ctx) {
  const list = sections.filter((s) => s.on || c.preview);
  if (!list.length) return null;
  return (
    <div className="sx-wrap">
      {list.map((s) => (
        <section key={s.id} id={"sx-" + s.id} data-sx={s.id} className={`sx sx-${s.type} pad-${s.pad} al-${s.align}` + (s.wide ? " wide" : "") + (s.hideM ? " hide-m" : "") + (s.hideD ? " hide-d" : "") + (!s.on ? " off" : "")}
          style={{ ...(s.bg ? { background: s.bg } : null), ...(s.bgImg ? { backgroundImage: `linear-gradient(rgba(0,0,0,${s.bgOv / 100}), rgba(0,0,0,${s.bgOv / 100})), url(${secImg(s.bgImg)})`, backgroundSize: "cover", backgroundPosition: "center" } : null), ...(s.fg ? { color: s.fg, "--sx-fg": s.fg } : s.bgImg ? { color: "#fff", "--sx-fg": "#fff" } : null) } as CSSProperties} aria-label={s.title || s.name}>
          <div className={s.wide ? "sx-in full" : "sx-in wrap"}><Body s={s} c={c} /></div>
        </section>
      ))}
    </div>
  );
}

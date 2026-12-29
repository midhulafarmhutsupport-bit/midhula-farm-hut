import type { Metadata } from "next";
import { liveOffers } from "@/lib/offers";
import { siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";
import { offBadge } from "@/lib/offerTypes";
import { getContent } from "@/lib/content";
import Ticker from "@/components/Ticker";

export const revalidate = 60;
export const metadata: Metadata = { title: "Live offers | Midhula Farm Hut", description: "Limited time offers from Midhula Farm Hut. Order on WhatsApp.", alternates: { canonical: "/offers" } };
/** Every live offer in one list. Each card opens the offer's own page, which has the WhatsApp button. */
export default async function AllOffers() {
  const [{ offers }, theme, { settings }] = await Promise.all([liveOffers(), siteTheme(), getContent()]);
  const look = settings.tickerStyle, tick = settings.showTicker && look.pages === "home-offers" ? [...(settings.announcement ? [{ text: settings.announcement, href: "/", external: false }] : []), ...look.msgs.map((m) => ({ text: m.text, href: m.href || "/", external: /^https:/.test(m.href) })), ...offers.filter((o) => o.inTicker).map((o) => ({ text: o.ticker, href: `/offers/${o.id}`, external: false }))] : [];
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      {tick.length > 0 && <Ticker items={tick} look={look} />}
      <header className="pd-head wrap"><a className="pd-back" href="/">&larr; Back to the shop</a></header>
      <main className="wrap pd-main lo lo-page">
        <h1>Live Offers</h1>
        <p style={{ color: "var(--muted)" }}>Limited time offers from the farm. Open one and order on WhatsApp.</p>
        {!offers.length && <p>No offers are live right now. Please check again soon.</p>}
        <div className="lo-row">
          {offers.map((o) => (
            <article className="lo-card" key={o.id}>
              <a className="lo-link" href={`/offers/${o.id}`}>
                <div className="lo-card-in">
                  <div className="lo-card-txt">
                    {offBadge(o) && <span className="lo-tag">{offBadge(o)}</span>}
                    <h4>{o.title}</h4>
                    {(o.price || o.original) && <div className="lo-card-price">{o.price && <b>{o.price}</b>}{o.original && <s>{o.original}</s>}</div>}
                  </div>
                  <span className="lo-thumb">{o.video ? /* eslint-disable-next-line jsx-a11y/media-has-caption */ <video src={o.video.includes("#") ? o.video : o.video + "#t=0.1"} poster={o.image ?? undefined} muted playsInline preload="metadata" /> : o.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={o.image} alt="" loading="lazy" /> : o.title.slice(0, 1)}</span>
                </div>
              </a>
              <div className="lo-card-foot"><div className="lo-card-chips">{o.chips.slice(0, 2).map((c) => <span key={c}>{c}</span>)}</div><a className="lo-go" style={{ display: "grid", placeItems: "center", textDecoration: "none" }} href={`/offers/${o.id}`} aria-label={`See ${o.title}`}>&rarr;</a></div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import { liveOffers } from "@/lib/offers";
import { siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";
import { getContent } from "@/lib/content";
import Ticker from "@/components/Ticker";
import AllOffersList from "@/components/AllOffers";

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
        {offers.length > 0 && <AllOffersList offers={offers} whatsapp={settings.whatsapp} label={settings.buttonText} live={settings.liveStyle} />}
      </main>
    </div>
  );
}

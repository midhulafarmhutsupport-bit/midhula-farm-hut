"use client";
import Offers from "@/components/Offers";
import { chipParts, type Offer } from "@/lib/offerTypes";
import type { LiveStyle } from "@/lib/liveStyle";

/** Every live offer, laid out exactly like the home page cards (same picture or video, chips, price, WhatsApp button). */
export default function AllOffers({ offers, whatsapp, label, live }: { offers: Offer[]; whatsapp: string; label: string; live: LiveStyle }) {
  const href = (o: Offer) => {
    const names = o.chips.map((c) => { const t = chipParts(c); return t.qty ? `${t.name} (${t.qty})` : t.name; });
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const text = `Hello Midhula Farm Hut, I am interested in the ${o.title}.${names.length ? " Products: " + names.join(", ") + "." : ""}${o.price ? " Offer price: " + o.price + "." : ""}${o.waText ? " " + o.waText : ""} Please confirm availability and delivery details. Offer link: ${origin}/offers/${o.id}`;
    return `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
  };
  return <Offers all title="" offers={offers} live={live} label={label} onOrder={() => {}} fishFor={() => []} onFish={() => {}} href={href} />;
}

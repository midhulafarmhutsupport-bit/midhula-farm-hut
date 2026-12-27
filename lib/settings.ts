import { type Collections, COLLECTIONS_DEFAULT } from "./homeCollections";
import type { Headings } from "./headings";
import { SOCIAL_DEFAULT, type SocialCfg } from "./socialCfg";
import { AQUARIUM_DEFAULT, type Aquarium } from "./aquarium";
import { HERO_DEFAULT, type Hero } from "./hero";
import type { Section } from "./sections";
import { LIVE_DEFAULT, type LiveStyle } from "./liveStyle";
import { TICKER_DEFAULT, type TickerStyle } from "./tickerStyle";
import { THEME_DEFAULT, type Theme } from "./theme";
// Site-wide switches. The admin panel (Supabase) overrides these; these values are the safe defaults when it is not connected.
export type Settings = {
  showPrices: boolean; // false hides every price and replaces it with an enquiry button
  enquiryOnly: boolean;
  floatingWhatsApp: boolean;
  whatsapp: string; // digits only, with country code
  template: string; // {product} and {price} are replaced
  buttonText: string;
  announcement: string | null;
  headings?: Headings; showReels: boolean; showReviews: boolean; showFollow: boolean; showHow: boolean; showTicker: boolean; showOffers: boolean; tickerStyle: TickerStyle; theme: Theme; youtubeUrl: string | null; showBlog: boolean; liveStyle: LiveStyle; social: SocialCfg; aquarium: Aquarium; collections: Collections; hero: Hero; sections: Section[]; tankBg: string | null; cardBg: string | null; tankBgCards: boolean; hiddenMedia: Record<string, string[]>; tankBgs: string[]; // on/off for whole website sections
};
export const SETTINGS: Settings = {
  showPrices: true,
  enquiryOnly: false,
  floatingWhatsApp: true,
  whatsapp: "918129120437",
  template: "Hi Midhula Farm Hut, I'm interested in: {product}{price}. Is it available?",
  buttonText: "Order on WhatsApp",
  announcement: null,
  showReels: true, showReviews: true, showFollow: true, showHow: true, showTicker: true, showOffers: true, tickerStyle: TICKER_DEFAULT, theme: THEME_DEFAULT, youtubeUrl: "https://www.youtube.com/channel/UCUtYMR_G5RFADsxhUkESfoQ", showBlog: true, liveStyle: LIVE_DEFAULT, social: SOCIAL_DEFAULT, aquarium: AQUARIUM_DEFAULT, collections: COLLECTIONS_DEFAULT, hero: HERO_DEFAULT, sections: [], tankBg: null, cardBg: null, tankBgCards: true, hiddenMedia: {}, tankBgs: [],
};

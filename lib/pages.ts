import "server-only";
import { serviceClient } from "./supabase/service";

export type SitePage = { slug: string; title: string; body: string; published: boolean; in_footer: boolean; sort_order: number; custom: boolean; edited: boolean };

// Starting text for the standard pages. The owner can change any of them in Admin > Pages; an edited copy is kept in the database.
// Format: a line starting with "## " is a heading, lines starting with "- " are a list, a blank line starts a new paragraph.
const D = (slug: string, title: string, sort_order: number, body: string) => ({ slug, title, body: body.trim(), published: true, in_footer: true, sort_order });
export const DEFAULT_PAGES = [
  D("about-us", "About us", 10, `
Midhula Farm Hut is a small ornamental fish farm at Nooluvally, Chembuchira post, Thrissur, Kerala. We keep and sell guppies, platies, swordtails, goldfish, cichlids, danios, bettas, shrimp, crayfish, live aquarium plants and fish food.

## How to buy
- Open any fish on the website and watch it swim in its own aquarium.
- Tap the order button. It opens WhatsApp with the name of the fish already typed in.
- We reply on WhatsApp with the current stock, the price, the size and how it can reach you.

## About the pictures on this website
The pictures of fish, plants, shrimp and crayfish on this website are AI-generated illustrations. They are not photographs of the exact fish we have in stock. Colour, pattern, fin shape and size of the real fish can be different.

Before you order, ask us on WhatsApp for a real photo or a short video of the fish you will receive. We are happy to send one.

## Contact
WhatsApp +91 81291 20437
Email midhulafarmhut@gmail.com
Nooluvally, Chembuchira post, Thrissur, Kerala
`),
  D("privacy-policy", "Privacy policy", 20, `
This page explains what information Midhula Farm Hut keeps when you use this website.

## What we keep
- Messages on WhatsApp. When you order or ask a question on WhatsApp, we see your phone number and your messages. WhatsApp's own privacy policy applies to that chat.
- Reviews. If you write a review we keep your name, place (optional), star rating and review text. A review is shown on the website only after we approve it.
- Anonymous visit statistics. We count which fish are opened, which are liked, how long a fish was looked at, which order buttons are tapped, and which searches found nothing. This is kept without your name, phone number or IP address. A scrambled code that changes every day is used only to count visitors once.

## What we do not do
- We do not sell or share your information with advertisers.
- We do not put advertising trackers on this website.
- We do not ask you to create an account to browse.

## On your device
The "like" hearts you tap are remembered on your own phone or computer so that they stay filled. You can clear them by clearing your browser data.

## Your choices
To remove a review you wrote or to ask what we hold about you, message us on WhatsApp +91 81291 20437 or email midhulafarmhut@gmail.com.

## Changes
If this policy changes, the new version will appear on this page.
`),
  D("refund-return-policy", "Refund, return and replacement policy", 30, `
We want you to be happy with what you receive. If we made a mistake or something is wrong with your order, tell us within 10 days of receiving it.

## What this covers
- We sent the wrong fish, plant, shrimp or item.
- The item is not what we confirmed with you on WhatsApp.
- Something is missing from your order.
- A fish, shrimp or plant arrived dead or badly damaged.

## How to tell us
- Message us on WhatsApp +91 81291 20437 within 10 days of receiving the order.
- Send your name, the date of the order and clear photos or a short video of the problem.
- For live fish, shrimp and plants, please record a video while opening the bag, and tell us as early as you can. Live animals can change quickly after a journey, so an early report lets us check properly.

## What we will do
After we check the photos or video, we will offer a replacement, or a refund. If you are refunded, the money goes back to the same account (UPI or bank account) that you paid from. We will confirm the decision with you on WhatsApp.

## What is not covered
- Problems reported after 10 days.
- Loss caused after delivery, for example by water that was not prepared properly, wrong temperature or overfeeding.
- Small differences in colour, pattern or size when a real photo or video was shared and agreed with you before the order. The pictures on this website are AI-generated illustrations, so please always check a real photo with us first.
- Changing your mind about a live animal after it has been delivered.

## Questions
Message us on WhatsApp +91 81291 20437 or email midhulafarmhut@gmail.com.
`),
  D("terms-of-use", "Terms of use", 40, `
By using this website you agree to these simple terms.

- This website shows what Midhula Farm Hut sells. Prices, stock, size and delivery are confirmed with you on WhatsApp before any order is final.
- All pictures on this website are AI-generated illustrations and are not photographs of the actual stock. Real photos or videos are available on request on WhatsApp.
- Reviews are written by customers and are shown after we approve them. We do not write reviews ourselves.
- We may change the website, the catalogue, prices and these pages at any time.
- Live animals need proper care. Please prepare your aquarium before the fish arrive.
- Our refund, return and replacement policy is on its own page.
`),
];

type Row = { slug: string; title: string; body: string; published: boolean; in_footer: boolean; sort_order: number };

/** Every page the visitor or the admin can see: built-in pages (with the owner's edits applied) plus pages the owner added. */
export async function allPages(): Promise<SitePage[]> {
  const rows = new Map<string, Row>();
  const db = serviceClient();
  if (db) {
    try {
      const r = await db.from("site_pages").select("slug,title,body,published,in_footer,sort_order");
      if (!r.error) for (const x of (r.data ?? []) as Row[]) rows.set(x.slug, x);
    } catch { /* fall back to the built-in text */ }
  }
  const out: SitePage[] = DEFAULT_PAGES.map((d) => { const r = rows.get(d.slug); return r ? { ...r, custom: false, edited: true } : { ...d, custom: false, edited: false }; });
  const std = new Set(DEFAULT_PAGES.map((d) => d.slug));
  for (const r of rows.values()) if (!std.has(r.slug)) out.push({ ...r, custom: true, edited: true });
  return out.sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title));
}
export const publicPages = async () => (await allPages()).filter((p) => p.published);
export const getPage = async (slug: string) => (await publicPages()).find((p) => p.slug === slug) ?? null;

/** Just the site theme (colours, fonts, default mode) for pages that do not load the whole catalogue. */
export async function siteTheme() {
  const { cleanTheme } = await import("./theme");
  try {
    const db = serviceClient(); if (!db) return cleanTheme(null);
    const { data } = await db.from("settings").select("theme").eq("id", 1).maybeSingle();
    return cleanTheme(data?.theme);
  } catch { return cleanTheme(null); }
}

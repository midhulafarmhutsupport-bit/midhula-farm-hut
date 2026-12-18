// Editable homepage text: "Why us" cards, "Good to know" boxes and the FAQ. Plain text formats so the owner can edit them safely.
export type BlockKey = "why" | "good" | "faq";
export type Why = { icon: string; title: string; text: string };
export type Good = { title: string; items: string[] };
export type Faq = { q: string; a: string };
export type Blocks = { why: Why[]; good: Good[]; faq: Faq[] };

export const DEFAULT_TEXT: Record<BlockKey, string> = {
  why: `farm | A real farm, not a middleman | Nooluvally, Chembuchira post, Thrissur. You deal with the farm directly, on WhatsApp.
video | See before you pay | Ask for a real photo or a short video of the exact fish you will get. We are happy to send one.
fish | Fish, shrimp, plants and food | Guppies, platies, swordtails, goldfish, cichlids, bettas, koi, shrimp, live plants and food in one place.
chat | Real people, quick replies | Tell us your tank and we will help you choose fish that suit it.
social | Seen by thousands | 28.7K followers on Instagram and 75K subscribers on YouTube watch our tanks every week.
shield | Clear rules | Our [refund and replacement policy](/p/refund-return-policy) and [about page](/p/about-us) are written in plain words.`,
  good: `## Choosing fish
- Tell us your tank size and what fish you already keep. We will tell you what mixes well.
- Price depends on size, age and the batch. Message us for today's price and stock.
- Colours and patterns of real fish can differ a little from the pictures. All pictures here are AI-generated, so ask for a real photo.

## Delivery and payment
- Tell us your place on WhatsApp. We confirm packing, delivery and the charge for your area.
- We confirm the total and how to pay in the chat before anything is sent.
- Please keep your phone with you on the delivery day so the fish are not left waiting.

## When the fish reach you
- Open the bag soon. Float it in your tank for about 20 to 30 minutes so the water temperature matches.
- Add a little tank water to the bag every 10 minutes, then gently release the fish. Do not pour the bag water into your tank.
- Keep new fish in a separate tub for a few days if you can, and feed lightly on the first day.
- If something is wrong, send a photo or video on WhatsApp the same day. See our [refund and replacement policy](/p/refund-return-policy).`,
  faq: `Q: Are the pictures real?
A: No. The pictures on this website are AI-generated illustrations. Ask us on WhatsApp for a real photo or video of the fish in stock.

Q: How do I order?
A: Tap Order on any fish. WhatsApp opens with the fish name already typed. We reply with stock, size, price and delivery.

Q: Why is there no price on some fish?
A: Prices change with size and batch, so we tell you the current price when you message us.

Q: Can I visit the farm?
A: Message us on WhatsApp first so we can tell you the best time to come. We are at Nooluvally, Chembuchira post, Thrissur.

Q: Do you deliver to my place?
A: Send us your town and pin code on WhatsApp and we will tell you how the fish can reach you.

Q: What if a fish arrives sick or dead?
A: Tell us on WhatsApp the same day with a photo or video. We handle it as written in our [refund and replacement policy](/p/refund-return-policy).`,
};

const lines = (t: string) => t.replace(/\r/g, "").split("\n");
export function parseWhy(t: string): Why[] {
  return lines(t).map((l) => l.split("|").map((x) => x.trim())).filter((p) => p.length >= 3 && p[1] && p[2])
    .map((p) => ({ icon: p[0].length <= 12 ? p[0] : Array.from(p[0]).slice(0, 2).join(""), title: p[1].slice(0, 80), text: p.slice(2).join(" | ").slice(0, 300) })).slice(0, 12);
}
export function parseGood(t: string): Good[] {
  const out: Good[] = [];
  for (const l of lines(t)) {
    if (l.startsWith("## ")) out.push({ title: l.slice(3).trim().slice(0, 80), items: [] });
    else if (l.startsWith("- ") && out.length) out[out.length - 1].items.push(l.slice(2).trim().slice(0, 400));
  }
  return out.filter((g) => g.title && g.items.length).slice(0, 8);
}
export function parseFaq(t: string): Faq[] {
  const out: Faq[] = []; let cur: Faq | null = null;
  for (const l of lines(t)) {
    if (/^Q:\s*/.test(l)) { cur = { q: l.replace(/^Q:\s*/, "").trim().slice(0, 200), a: "" }; out.push(cur); }
    else if (/^A:\s*/.test(l) && cur) cur.a = l.replace(/^A:\s*/, "").trim();
    else if (cur && l.trim()) cur.a += " " + l.trim();
  }
  return out.map((f) => ({ ...f, a: f.a.slice(0, 800) })).filter((f) => f.q && f.a).slice(0, 20);
}
export const defaultBlocks = (): Blocks => ({ why: parseWhy(DEFAULT_TEXT.why), good: parseGood(DEFAULT_TEXT.good), faq: parseFaq(DEFAULT_TEXT.faq) });

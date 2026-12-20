// Editable homepage text: "Why us" cards, "Good to know" boxes and the FAQ. Plain text formats so the owner can edit them safely.
export type BlockKey = "why" | "good" | "faq";
export type Why = { icon: string; title: string; text: string };
export type Good = { title: string; items: string[] };
export type Faq = { q: string; a: string };
export type Blocks = { why: Why[]; good: Good[]; faq: Faq[] };

export const DEFAULT_TEXT: Record<BlockKey, string> = {
  why: `farm | Straight from our tanks | Every fish here is kept at our farm in Nooluvally, Thrissur. You talk to the farm, not a middleman.
video | See it before you pay | Ask on WhatsApp and we send a real photo or video of the exact fish you will get.
chat | Tell us your tank | Share the tank size and what already swims in it. We tell you what will live well with it.
social | Watch us before you buy | 28.7K follow us on Instagram and 75K on YouTube. See the farm and the fish there first.`,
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
  faq: `Q: Are the fish photos real, and can I see the actual fish?
A: The pictures on this website are AI-generated illustrations, not photos of the exact fish. Ask us on WhatsApp for a real photo or video of the fish in stock.

Q: How can I place an order?
A: Tap Order on any fish. WhatsApp opens with the fish name already typed. We reply with stock, size, price and delivery.

Q: Why do some fish have prices listed as 'Ask on WhatsApp'?
A: Prices change with size and batch, so we tell you the current price when you message us.

Q: Can I visit Midhula Farm Hut in person?
A: Message us on WhatsApp first so we can tell you the best time to come. We are at Nooluvally, Chembuchira post, Thrissur.

Q: Do you deliver ornamental fish to my location?
A: Send us your town and pin code on WhatsApp and we will tell you how the fish can reach you.

Q: How are fish packed for safe delivery?
A: Tell us your place on WhatsApp. We confirm the packing, delivery and the charge for your area before anything is sent.

Q: What should I do when my fish arrive?
A: Open the bag soon and float it in your tank for about 20 to 30 minutes so the water temperature matches. Add a little tank water to the bag every 10 minutes, then gently release the fish. Do not pour the bag water into your tank.

Q: What happens if a fish arrives in poor condition?
A: Tell us on WhatsApp the same day with a photo or video. We handle it as written in our [refund and replacement policy](/p/refund-return-policy).

Q: Can you help me choose compatible fish for my aquarium?
A: Yes. Tell us your tank size and what fish you already keep, and we will tell you what mixes well.

Q: How can I check fish availability before ordering?
A: Message us on WhatsApp for today's stock and price. Tap Order on any fish and the fish name is already typed for you.`,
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

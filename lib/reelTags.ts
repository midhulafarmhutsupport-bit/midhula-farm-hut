// Ordering options of one product tagged in a reel. Every value is checked here, on the server and in the browser, so nothing odd can reach the page or the WhatsApp message.
export type ReelTag = {
  slug: string; name: string; kind: "fish" | "plant"; on: boolean;
  unit: string;        // PC, PCS, Pair, Pack, Set, Bundle, Plant, Pot or a custom word
  qtys: number[];      // quick choices shown to the customer
  custom: boolean;     // customer may type another number
  min: number; max: number; step: number;
  per: number;         // pieces in one unit (a pack of 6 = 6). 0 = not a pack
  price: string;       // optional, shown to the customer and sent in the message only when filled
  stock: string;       // optional note typed by the owner, for example "Available now". Empty = say nothing
};
export const UNITS = ["PC", "PCS", "Pair", "Pack", "Set", "Bundle", "Plant", "Pot"] as const;
export const tagDefault = (kind: "fish" | "plant", name: string, slug = ""): ReelTag => ({
  slug, name: name.slice(0, 60), kind, on: true, unit: kind === "plant" ? "Plant" : "PCS",
  qtys: kind === "plant" ? [1, 3, 5, 10] : [1, 3, 6, 12], custom: true, min: 1, max: 500, step: 1, per: 0, price: "", stock: "",
});
const int = (v: unknown, d: number, lo: number, hi: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
export function cleanTags(raw: unknown): ReelTag[] {
  const out: ReelTag[] = [];
  for (const x of Array.isArray(raw) ? raw : []) {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const name = String(o.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60); if (name.length < 2) continue;
    const kind = o.kind === "plant" ? "plant" : "fish", d = tagDefault(kind, name);
    const min = int(o.min, 1, 1, 500), max = int(o.max, 500, min, 1000), step = int(o.step, 1, 1, 100);
    const qtys = [...new Set((Array.isArray(o.qtys) ? o.qtys : d.qtys).map((q) => int(q, 0, 0, 1000)).filter((q) => q >= min && q <= max))].sort((a, b) => a - b).slice(0, 8);
    out.push({
      slug: /^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(o.slug ?? "")) ? String(o.slug) : "", name, kind, on: o.on !== false,
      unit: String(o.unit ?? d.unit).replace(/[^\p{L}\p{N} .-]/gu, "").trim().slice(0, 12) || d.unit,
      qtys, custom: o.custom !== false, min, max, step, per: int(o.per, 0, 0, 500),
      price: String(o.price ?? "").trim().slice(0, 30), stock: String(o.stock ?? "").trim().slice(0, 60),
    });
    if (out.length >= 20) break;
  }
  return out;
}
/** "3 PCS", "1 Pair", "2 Packs". PCS and PC are counts, so they never get an extra s. */
export function fmtQty(t: Pick<ReelTag, "unit">, n: number) {
  const u = t.unit, low = u.toLowerCase();
  if (low === "pc" || low === "pcs") return `${n} ${u.toUpperCase()}`;
  return `${n} ${u}${n === 1 || /s$/i.test(u) ? "" : "s"}`;
}
export const isPack = (t: Pick<ReelTag, "per">) => t.per > 1;
/** Why a typed number is not allowed, or "" when it is fine. */
export function qtyProblem(t: ReelTag, n: number): string {
  if (!Number.isInteger(n) || n < 1) return "Enter a whole number";
  if (n < t.min) return `At least ${t.min}`;
  if (n > t.max) return `At most ${t.max}`;
  if (t.step > 1 && (n - t.min) % t.step !== 0) return `In steps of ${t.step} from ${t.min}`;
  return "";
}
export type OrderLine = { tag: ReelTag; qty: number };
/** The WhatsApp text. It is only an enquiry: it never says an order is confirmed and never claims stock. */
export function buildReelMessage(title: string, lines: OrderLine[], intro = "", link = ""): string {
  const head = (intro.trim() || "Hello Midhula Farm Hut!\n\nI would like to enquire about ordering these products from your Reel:").replace(/\{reel\}/g, title);
  const body = lines.map((l, i) => {
    const t = l.tag, r = [`${i + 1}. ${t.name}`, `   Quantity: ${fmtQty(t, l.qty)}`];
    if (isPack(t)) { r.push(`   Pack size: ${t.per} ${t.kind === "plant" ? "Plants" : "PCS"} per ${t.unit.toLowerCase().replace(/s$/, "")}`); r.push(`   Total: ${t.per * l.qty} ${t.kind === "plant" ? "Plants" : "Fish"}`); }
    if (t.price) r.push(`   Price: ${/^\d[\d,.]*$/.test(t.price) ? "₹" + t.price : t.price} (as listed)`);
    return r.join("\n");
  }).join("\n\n");
  return `${head}\n\nReel: ${title || "Reel"}\n\n${body}\n\n${link ? link + "\n\n" : ""}Please confirm availability and final pricing.\n\nThank you!`;
}

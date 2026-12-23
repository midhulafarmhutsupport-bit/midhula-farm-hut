// Look of the moving bar at the top. Saved from Admin → Offers → "Moving bar style". Every value is checked, so nothing odd can reach the page.
export type TickerStyle = {
  dir: "ltr" | "rtl"; speed: "slow" | "normal" | "fast";
  font: "body" | "display" | "serif" | "mono" | "script"; size: "s" | "m" | "l"; weight: "500" | "700" | "800"; upper: boolean;
  text: string; bg1: string; bg2: string; border: string; borderW: 0 | 1 | 2 | 3; borderStyle: "solid" | "dashed" | "dotted" | "double" | "glow";
  blink: "none" | "soft" | "flash" | "glow"; icon: "star" | "dot" | "fish" | "none";
  mode: "scroll" | "static"; align: "left" | "center"; pauseHover: boolean; onMobile: boolean; onDesktop: boolean;
  msgs: { text: string; href: string }[]; // extra messages typed here (the Settings announcement and offers still run too)
  start: string; end: string; // optional YYYY-MM-DD window; empty = always
  pages: "home" | "home-offers";
};
export const TICKER_DEFAULT: TickerStyle = {
  dir: "ltr", speed: "slow", font: "body", size: "s", weight: "500", upper: false,
  text: "#ffffff", bg1: "#0a6fa3", bg2: "#0a6fa3", border: "#d92383", borderW: 0, borderStyle: "solid", blink: "none", icon: "dot",
  mode: "scroll", align: "center", pauseHover: true, onMobile: true, onDesktop: true,
  msgs: [], start: "", end: "", pages: "home",
};
export const TICKER_FONTS: Record<TickerStyle["font"], { label: string; css: string }> = {
  body: { label: "Clean (default)", css: 'var(--font-b), system-ui, sans-serif' },
  display: { label: "Bold display", css: 'var(--font-d), "Trebuchet MS", sans-serif' },
  serif: { label: "Classic serif", css: 'Georgia, "Times New Roman", serif' },
  mono: { label: "Typewriter", css: 'ui-monospace, "Courier New", monospace' },
  script: { label: "Handwritten", css: '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive' },
};
export const TICKER_PRESETS: { name: string; s: Partial<TickerStyle> }[] = [
  { name: "Dark green", s: { text: "#ffffff", bg1: "#087443", bg2: "#0b5a37", border: "#159b58", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Ocean blue", s: { text: "#ffffff", bg1: "#0a6fa3", bg2: "#0a6fa3", border: "#7cc7ee", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Magenta", s: { text: "#ffffff", bg1: "#d92383", bg2: "#c01e73", border: "#ffffff", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Fresh green", s: { text: "#06210f", bg1: "#35e07a", bg2: "#9af0b9", border: "#0f7a3b", borderW: 1, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Premium gold", s: { text: "#2a1b00", bg1: "#f2c14e", bg2: "#e0a526", border: "#7a5200", borderW: 1, borderStyle: "solid", blink: "none", upper: false, weight: "700" } },
  { name: "Midnight dark", s: { text: "#dfe3ee", bg1: "#0d1018", bg2: "#121722", border: "#283046", borderW: 1, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
];
const HEX = /^#[0-9a-fA-F]{6}$/;
const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (typeof v === "string" && (ok as readonly string[]).includes(v) ? (v as T) : d);
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : d);
export function cleanTicker(raw: unknown): TickerStyle {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, D = TICKER_DEFAULT;
  const w = Number(r.borderW);
  return {
    dir: pick(r.dir, ["ltr", "rtl"], D.dir), speed: pick(r.speed, ["slow", "normal", "fast"], D.speed),
    font: pick(r.font, ["body", "display", "serif", "mono", "script"], D.font), size: pick(r.size, ["s", "m", "l"], D.size),
    weight: pick(r.weight, ["500", "700", "800"], D.weight), upper: r.upper === true,
    text: hex(r.text, D.text), bg1: hex(r.bg1, D.bg1), bg2: hex(r.bg2, D.bg2), border: hex(r.border, D.border),
    borderW: (w === 0 || w === 1 || w === 2 || w === 3 ? w : D.borderW) as 0 | 1 | 2 | 3,
    borderStyle: pick(r.borderStyle, ["solid", "dashed", "dotted", "double", "glow"], D.borderStyle),
    blink: pick(r.blink, ["none", "soft", "flash", "glow"], D.blink), icon: pick(r.icon, ["star", "dot", "fish", "none"], D.icon),
    mode: pick(r.mode, ["scroll", "static"], D.mode), align: pick(r.align, ["left", "center"], D.align),
    pauseHover: r.pauseHover !== false, onMobile: r.onMobile !== false, onDesktop: r.onDesktop !== false,
    msgs: (Array.isArray(r.msgs) ? r.msgs : []).map((m) => { const o = (m && typeof m === "object" ? m : {}) as Record<string, unknown>; return { text: String(o.text ?? "").trim().slice(0, 200), href: cleanHref(o.href) }; }).filter((m) => m.text).slice(0, 8),
    start: day(r.start), end: day(r.end), pages: r.pages === "home-offers" ? "home-offers" : "home",
  };
}
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");
/** Only a site path, an https link or a WhatsApp link may be used as a message link. */
const cleanHref = (v: unknown) => { const s = String(v ?? "").trim().slice(0, 300); return /^(\/|#|https:\/\/)/.test(s) ? s : ""; };
/** True when today (India time, the farm's time) is inside the optional start/end window. */
export function tickerInWindow(l: Pick<TickerStyle, "start" | "end">, now = Date.now()) {
  const today = new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10);
  return (!l.start || today >= l.start) && (!l.end || today <= l.end);
}

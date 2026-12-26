// Look of the moving bar at the top. Saved from Admin → Offers → "Moving bar style". Every value is checked, so nothing odd can reach the page.
export type TickerStyle = {
  dir: "ltr" | "rtl"; speed: "slow" | "normal" | "fast";
  font: "body" | "display" | "serif" | "mono" | "script" | "poppins" | "inter" | "roboto" | "system"; size: "s" | "m" | "l"; weight: "500" | "700" | "800"; upper: boolean;
  text: string; bg1: string; bg2: string; bgMid: string; border: string; border2: string; borderW: 0 | 1 | 2 | 3; borderStyle: "solid" | "dashed" | "dotted" | "double" | "glow";
  blink: "none" | "soft" | "flash" | "glow"; icon: "star" | "dot" | "fish" | "none";
  mode: "scroll" | "static" | "rotate"; rotateSecs: number; align: "left" | "center" | "right"; letter: number; lh: number; barH: number; pad: number; sticky: boolean; pauseHover: boolean; onMobile: boolean; onDesktop: boolean;
  msgs: { text: string; href: string; icon: string; tab: boolean; on: boolean }[]; // extra messages typed here (the Settings announcement and offers still run too)
  start: string; end: string; // optional YYYY-MM-DD window; empty = always
  pages: "home" | "home-offers";
};
export const TICKER_DEFAULT: TickerStyle = {
  dir: "ltr", speed: "slow", font: "body", size: "s", weight: "500", upper: false,
  text: "#ffffff", bg1: "#0a6fa3", bg2: "#0a6fa3", bgMid: "", border: "#d92383", border2: "", borderW: 0, borderStyle: "solid", blink: "none", icon: "none",
  mode: "scroll", rotateSecs: 4, align: "center", letter: 0, lh: 1.4, barH: 0, pad: 0, sticky: true, pauseHover: true, onMobile: true, onDesktop: true,
  msgs: [], start: "", end: "", pages: "home",
};
export const TICKER_FONTS: Record<TickerStyle["font"], { label: string; css: string }> = {
  body: { label: "Clean (default)", css: 'var(--font-b), system-ui, sans-serif' },
  display: { label: "Bold display", css: 'var(--font-d), "Trebuchet MS", sans-serif' },
  serif: { label: "Classic serif", css: 'Georgia, "Times New Roman", serif' },
  mono: { label: "Typewriter", css: 'ui-monospace, "Courier New", monospace' },
  poppins: { label: "Poppins", css: '"Poppins", system-ui, sans-serif' },
  inter: { label: "Inter", css: '"Inter", system-ui, sans-serif' },
  roboto: { label: "Roboto", css: '"Roboto", system-ui, sans-serif' },
  system: { label: "System default", css: "system-ui, -apple-system, Segoe UI, sans-serif" },
  script: { label: "Handwritten", css: '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive' },
};
export const TICKER_PRESETS: { name: string; s: Partial<TickerStyle> }[] = [
  { name: "Deep teal", s: { text: "#aaf5e0", bg1: "#0f5c63", bg2: "#0b4a50", border: "#2a9aa3", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Natural green", s: { text: "#ffffff", bg1: "#087443", bg2: "#0b5a37", border: "#159b58", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Ocean blue", s: { text: "#ffffff", bg1: "#0a6fa3", bg2: "#0a6fa3", border: "#7cc7ee", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Magenta", s: { text: "#ffffff", bg1: "#d92383", bg2: "#c01e73", border: "#ffffff", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Fresh green", s: { text: "#06210f", bg1: "#35e07a", bg2: "#9af0b9", border: "#0f7a3b", borderW: 1, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
  { name: "Premium gold", s: { text: "#2a1b00", bg1: "#f2c14e", bg2: "#e0a526", border: "#7a5200", borderW: 1, borderStyle: "solid", blink: "none", upper: false, weight: "700" } },
  { name: "Sunset coral", s: { text: "#ffffff", bg1: "#e0533d", bg2: "#c13c2b", border: "#ffd0c4", borderW: 0, borderStyle: "solid", blink: "none", upper: false, weight: "700" } },
  { name: "Luxury dark", s: { text: "#dfe3ee", bg1: "#0d1018", bg2: "#121722", border: "#283046", borderW: 1, borderStyle: "solid", blink: "none", upper: false, weight: "500" } },
];
/** Famous gradients: background (left, optional middle, right) and a matching gradient border. */
export const TICKER_GRADIENTS: { name: string; s: Partial<TickerStyle> }[] = [
  { name: "Instagram", s: { text: "#ffffff", bg1: "#833ab4", bgMid: "#fd1d1d", bg2: "#fcb045", border: "#fcb045", border2: "#833ab4" } },
  { name: "Sunset", s: { text: "#ffffff", bg1: "#ff512f", bgMid: "", bg2: "#dd2476", border: "#ffb199", border2: "#ff0844" } },
  { name: "Ocean", s: { text: "#ffffff", bg1: "#2193b0", bgMid: "", bg2: "#6dd5ed", border: "#6dd5ed", border2: "#2193b0" } },
  { name: "Aurora", s: { text: "#ffffff", bg1: "#00c6ff", bgMid: "", bg2: "#0072ff", border: "#00c6ff", border2: "#0072ff" } },
  { name: "Mint fresh", s: { text: "#06210f", bg1: "#11998e", bgMid: "", bg2: "#38ef7d", border: "#38ef7d", border2: "#11998e" } },
  { name: "Royal purple", s: { text: "#ffffff", bg1: "#4e54c8", bgMid: "", bg2: "#8f94fb", border: "#8f94fb", border2: "#4e54c8" } },
  { name: "Gold rush", s: { text: "#2a1b00", bg1: "#f7971e", bgMid: "", bg2: "#ffd200", border: "#7a5200", border2: "#f7971e" } },
  { name: "Cotton candy", s: { text: "#3a0a2a", bg1: "#ff9a9e", bgMid: "", bg2: "#fad0c4", border: "#ff6a88", border2: "#ff99ac" } },
  { name: "Midnight", s: { text: "#ffffff", bg1: "#0f2027", bgMid: "#203a43", bg2: "#2c5364", border: "#6dd5ed", border2: "#2c5364" } },
  { name: "Pink to orange", s: { text: "#ffffff", bg1: "#ee0979", bgMid: "", bg2: "#ff6a00", border: "#ffd0c4", border2: "#ee0979" } },
];
const HEX = /^#[0-9a-fA-F]{6}$/;
const num = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n * 10) / 10)) : d; };
const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (typeof v === "string" && (ok as readonly string[]).includes(v) ? (v as T) : d);
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : d);
export function cleanTicker(raw: unknown): TickerStyle {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, D = TICKER_DEFAULT;
  const w = Number(r.borderW);
  return {
    dir: pick(r.dir, ["ltr", "rtl"], D.dir), speed: pick(r.speed, ["slow", "normal", "fast"], D.speed),
    font: pick(r.font, ["body", "display", "serif", "mono", "script", "poppins", "inter", "roboto", "system"], D.font), size: pick(r.size, ["s", "m", "l"], D.size),
    weight: pick(r.weight, ["500", "700", "800"], D.weight), upper: r.upper === true,
    text: hex(r.text, D.text), bg1: hex(r.bg1, D.bg1), bg2: hex(r.bg2, D.bg2), bgMid: hex(r.bgMid, ""), border: hex(r.border, D.border), border2: hex(r.border2, ""),
    borderW: (w === 0 || w === 1 || w === 2 || w === 3 ? w : D.borderW) as 0 | 1 | 2 | 3,
    borderStyle: pick(r.borderStyle, ["solid", "dashed", "dotted", "double", "glow"], D.borderStyle),
    blink: pick(r.blink, ["none", "soft", "flash", "glow"], D.blink), icon: r.icon === "star" || r.icon === "fish" ? r.icon : "none", // the old automatic dot is gone: only an icon you choose is shown
    mode: pick(r.mode, ["scroll", "static", "rotate"], D.mode), rotateSecs: num(r.rotateSecs, 2, 15, D.rotateSecs), align: pick(r.align, ["left", "center", "right"], D.align), letter: num(r.letter, 0, 3, 0), lh: num(r.lh, 1, 2, D.lh), barH: Number(r.barH) === 0 ? 0 : num(r.barH, 28, 80, 0), pad: num(r.pad, 0, 40, 0), sticky: r.sticky !== false,
    pauseHover: r.pauseHover !== false, onMobile: r.onMobile !== false, onDesktop: r.onDesktop !== false,
    msgs: (Array.isArray(r.msgs) ? r.msgs : []).map((m) => { const o = (m && typeof m === "object" ? m : {}) as Record<string, unknown>; return { text: String(o.text ?? "").trim().slice(0, 200), href: cleanHref(o.href), icon: String(o.icon ?? "").trim().slice(0, 4), tab: o.tab === true, on: o.on !== false }; }).filter((m) => m.text).slice(0, 8),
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

/** Text colours offered as swatches in the announcement bar settings. */
export const TEXT_COLOURS: { name: string; hex: string }[] = [
  { name: "Pure White", hex: "#ffffff" }, { name: "Aqua Mint", hex: "#aaf5e0" }, { name: "Ice Blue", hex: "#d6efff" }, { name: "Soft Cyan", hex: "#9ff0f7" },
  { name: "Golden Yellow", hex: "#ffd75e" }, { name: "Warm Cream", hex: "#fff2d6" }, { name: "Coral", hex: "#ff8a73" }, { name: "Lavender", hex: "#d9c9ff" },
  { name: "Silver", hex: "#d5dae3" }, { name: "Lime", hex: "#c6f26b" }, { name: "Peach", hex: "#ffc9a3" }, { name: "Soft Pink", hex: "#ffc4de" },
];
const lin = (c: number) => (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
/** WCAG contrast ratio between two #rrggbb colours (1 to 21). */
export function contrast(a: string, b: string) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
/** Accepts "fff", "#fff", "ffcc00" or "#FFCC00" and returns "#rrggbb", or "" when it is not a colour. */
export function normHex(v: string) { let s = v.trim().replace(/^#/, "").toLowerCase(); if (/^[0-9a-f]{3}$/.test(s)) s = s.split("").map((c) => c + c).join(""); return /^[0-9a-f]{6}$/.test(s) ? "#" + s : ""; }
/** Messages typed in the editor, ready for the bar: switched-off ones are dropped and the icon goes in front. */
export const tickerMsgItems = (msgs: TickerStyle["msgs"], fallback: string) => msgs.filter((m) => m.on !== false && m.text.trim()).map((m) => ({ text: (m.icon ? m.icon + " " : "") + m.text, href: m.href || fallback, external: m.tab || !m.href || /^https:/.test(m.href) }));

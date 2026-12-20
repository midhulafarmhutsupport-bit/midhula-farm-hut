// Site look chosen in Admin → Theme: colours, fonts and the default light/dark mode. Every value is checked; the default theme adds no CSS at all.
export type Theme = {
  accent: string; accent2: string; bg: string; panel: string; text: string;
  fontHead: keyof typeof HEAD_FONTS; fontBody: keyof typeof BODY_FONTS; mode: "dark" | "light" | "auto";
};
export const HEAD_FONTS = {
  bricolage: { label: "Bricolage Grotesque (default)", css: '"Bricolage Grotesque"', g: "Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800", fb: '"Trebuchet MS", system-ui, sans-serif' },
  poppins: { label: "Poppins (round, friendly)", css: '"Poppins"', g: "Poppins:wght@500;700;800", fb: "system-ui, sans-serif" },
  montserrat: { label: "Montserrat (clean, wide)", css: '"Montserrat"', g: "Montserrat:wght@500;700;800", fb: "system-ui, sans-serif" },
  outfit: { label: "Outfit (modern)", css: '"Outfit"', g: "Outfit:wght@500;700;800", fb: "system-ui, sans-serif" },
  space: { label: "Space Grotesk (techy)", css: '"Space Grotesk"', g: "Space+Grotesk:wght@500;700", fb: "system-ui, sans-serif" },
  playfair: { label: "Playfair Display (elegant serif)", css: '"Playfair Display"', g: "Playfair+Display:wght@500;700;800", fb: "Georgia, serif" },
  fraunces: { label: "Fraunces (soft serif)", css: '"Fraunces"', g: "Fraunces:wght@500;700;800", fb: "Georgia, serif" },
  baloo: { label: "Baloo 2 (playful)", css: '"Baloo 2"', g: "Baloo+2:wght@500;700;800", fb: "system-ui, sans-serif" },
} as const;
export const BODY_FONTS = {
  dm: { label: "DM Sans (default)", css: '"DM Sans"', g: "DM+Sans:wght@400;500;700", fb: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  inter: { label: "Inter (neutral)", css: '"Inter"', g: "Inter:wght@400;500;700", fb: "system-ui, sans-serif" },
  nunito: { label: "Nunito (soft)", css: '"Nunito"', g: "Nunito:wght@400;500;700", fb: "system-ui, sans-serif" },
  mulish: { label: "Mulish (clear)", css: '"Mulish"', g: "Mulish:wght@400;500;700", fb: "system-ui, sans-serif" },
  poppins: { label: "Poppins", css: '"Poppins"', g: "Poppins:wght@400;500;700", fb: "system-ui, sans-serif" },
  lora: { label: "Lora (serif)", css: '"Lora"', g: "Lora:wght@400;500;700", fb: "Georgia, serif" },
} as const;
export const THEME_DEFAULT: Theme = { accent: "#ff4fb0", accent2: "#4a4fe6", bg: "#090c12", panel: "#121722", text: "#f3f4f8", fontHead: "bricolage", fontBody: "dm", mode: "dark" };
export const THEME_PRESETS: { name: string; t: Partial<Theme> }[] = [
  { name: "Midhula pink (default)", t: { accent: "#ff4fb0", accent2: "#4a4fe6", bg: "#090c12", panel: "#121722", text: "#f3f4f8" } },
  { name: "Ocean blue", t: { accent: "#2bb7ff", accent2: "#3b4ce0", bg: "#07111c", panel: "#0e1c2c", text: "#eef6ff" } },
  { name: "Forest green", t: { accent: "#35e07a", accent2: "#0f9d8a", bg: "#08120d", panel: "#0f1d16", text: "#effaf3" } },
  { name: "Sunset orange", t: { accent: "#ff8a3d", accent2: "#e0245e", bg: "#120b09", panel: "#1e1411", text: "#fff3ec" } },
  { name: "Royal purple", t: { accent: "#b47cff", accent2: "#5b4ce0", bg: "#0e0a18", panel: "#171126", text: "#f5f0ff" } },
];
const HEX = /^#[0-9a-fA-F]{6}$/;
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : d);
const key = <T extends object>(v: unknown, o: T, d: keyof T) => (typeof v === "string" && Object.prototype.hasOwnProperty.call(o, v) ? (v as keyof T) : d);
export function cleanTheme(raw: unknown): Theme {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, D = THEME_DEFAULT;
  return {
    accent: hex(r.accent, D.accent), accent2: hex(r.accent2, D.accent2), bg: hex(r.bg, D.bg), panel: hex(r.panel, D.panel), text: hex(r.text, D.text),
    fontHead: key(r.fontHead, HEAD_FONTS, D.fontHead), fontBody: key(r.fontBody, BODY_FONTS, D.fontBody),
    mode: r.mode === "light" || r.mode === "auto" ? r.mode : "dark",
  };
}
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

/** Google Fonts stylesheet for the chosen fonts (null when both are the defaults, which the layout already loads). */
export function fontHref(t: Theme): string | null {
  const fam: string[] = [];
  if (t.fontHead !== THEME_DEFAULT.fontHead) fam.push(HEAD_FONTS[t.fontHead].g);
  if (t.fontBody !== THEME_DEFAULT.fontBody && !(t.fontBody === "poppins" && t.fontHead === "poppins")) fam.push(BODY_FONTS[t.fontBody].g);
  return fam.length ? `https://fonts.googleapis.com/css2?${fam.map((f) => "family=" + f).join("&")}&display=swap` : null;
}
/** CSS variables for the theme. Same names the site stylesheet already uses. */
export function themeVars(t: Theme): Record<string, string> {
  const dark = mix(t.accent, "#000000", 0.22);
  return {
    "--amber": t.accent, "--magenta": dark, "--blue": t.accent2,
    "--grad": `linear-gradient(100deg, ${t.accent}, ${dark} 48%, ${t.accent2})`,
    "--ink": t.bg, "--panel": t.panel, "--panel2": mix(t.panel, t.text, 0.05), "--line": mix(t.panel, t.text, 0.14),
    "--fg": t.text, "--muted": mix(t.text, t.bg, 0.36), "--silver": mix(t.text, t.bg, 0.1),
    "--font-d": `${HEAD_FONTS[t.fontHead].css}, ${HEAD_FONTS[t.fontHead].fb}`, "--font-b": `${BODY_FONTS[t.fontBody].css}, ${BODY_FONTS[t.fontBody].fb}`,
  };
}
const css = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(";");
/** Stylesheet text for the live site. Empty for the default theme. In light mode the neutrals are fixed and only the accent colours and fonts carry over. */
export function themeCss(t: Theme): string {
  const D = THEME_DEFAULT;
  const same = (Object.keys(D) as (keyof Theme)[]).filter((k) => k !== "mode").every((k) => t[k] === D[k]);
  if (same) return "";
  const v = themeVars(t), fonts = { "--font-d": v["--font-d"], "--font-b": v["--font-b"] };
  const light = { "--amber": mix(t.accent, "#000000", 0.32), "--magenta": mix(t.accent, "#000000", 0.4), "--blue": t.accent2, "--grad": v["--grad"], ...fonts };
  return `:root{${css(v)}}:root[data-theme="light"]{${css(light)}}`;
}
/** Variables for the live preview in the admin (light uses the fixed light neutrals). */
export function previewVars(t: Theme, light: boolean): Record<string, string> {
  const v = themeVars(t);
  return light ? { ...v, "--ink": "#f6f4f8", "--panel": "#ffffff", "--panel2": "#f0edf5", "--line": "#ddd6e8", "--fg": "#17131f", "--muted": "#5d566b", "--silver": "#3a3347", "--amber": mix(t.accent, "#000000", 0.32) } : v;
}

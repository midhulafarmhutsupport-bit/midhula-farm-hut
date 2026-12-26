// Site look chosen in Admin → Theme: colours, fonts and the default light/dark mode. Every value is checked; the default theme adds no CSS at all.
export type Theme = {
  accent: string; accent2: string; bg: string; panel: string; text: string;
  fontHead: keyof typeof HEAD_FONTS; fontBody: keyof typeof BODY_FONTS; mode: "dark" | "light" | "auto";
};
export const HEAD_FONTS = {
  manrope: { label: "Manrope", css: '"Manrope"', g: "Manrope:wght@500;600;700;800", fb: "system-ui, sans-serif" },
  jakarta: { label: "Plus Jakarta Sans", css: '"Plus Jakarta Sans"', g: "Plus+Jakarta+Sans:wght@500;600;700;800", fb: "system-ui, sans-serif" },
  bricolage: { label: "Bricolage Grotesque", css: '"Bricolage Grotesque"', g: "Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800", fb: '"Trebuchet MS", system-ui, sans-serif' },
  poppins: { label: "Poppins", css: '"Poppins"', g: "Poppins:wght@500;600;700", fb: "system-ui, sans-serif" },
  montserrat: { label: "Montserrat (default)", css: '"Montserrat"', g: "Montserrat:wght@400;500;600;700;800", fb: "system-ui, sans-serif" },
  outfit: { label: "Outfit (modern)", css: '"Outfit"', g: "Outfit:wght@500;700;800", fb: "system-ui, sans-serif" },
  space: { label: "Space Grotesk (techy)", css: '"Space Grotesk"', g: "Space+Grotesk:wght@500;700", fb: "system-ui, sans-serif" },
  playfair: { label: "Playfair Display (elegant serif)", css: '"Playfair Display"', g: "Playfair+Display:wght@500;700;800", fb: "Georgia, serif" },
  fraunces: { label: "Fraunces (soft serif)", css: '"Fraunces"', g: "Fraunces:wght@500;700;800", fb: "Georgia, serif" },
  inter: { label: "Inter", css: '"Inter"', g: "Inter:wght@500;600;700;800", fb: "system-ui, sans-serif" },
  dm: { label: "DM Sans", css: '"DM Sans"', g: "DM+Sans:wght@500;700", fb: "system-ui, sans-serif" },
  nunitosans: { label: "Nunito Sans", css: '"Nunito Sans"', g: "Nunito+Sans:wght@600;700;800", fb: "system-ui, sans-serif" },
  roboto: { label: "Roboto", css: '"Roboto"', g: "Roboto:wght@500;700", fb: "system-ui, sans-serif" },
  opensans: { label: "Open Sans", css: '"Open Sans"', g: "Open+Sans:wght@600;700;800", fb: "system-ui, sans-serif" },
  baloo: { label: "Baloo 2 (playful)", css: '"Baloo 2"', g: "Baloo+2:wght@500;700;800", fb: "system-ui, sans-serif" },
} as const;
export const BODY_FONTS = {
  dm: { label: "DM Sans", css: '"DM Sans"', g: "DM+Sans:wght@400;500;700", fb: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  inter: { label: "Inter", css: '"Inter"', g: "Inter:wght@400;500;600;700", fb: "system-ui, sans-serif" },
  montserrat: { label: "Montserrat (default)", css: '"Montserrat"', g: "Montserrat:wght@400;500;600;700;800", fb: "system-ui, sans-serif" },
  nunito: { label: "Nunito (soft)", css: '"Nunito"', g: "Nunito:wght@400;500;700", fb: "system-ui, sans-serif" },
  mulish: { label: "Mulish (clear)", css: '"Mulish"', g: "Mulish:wght@400;500;700", fb: "system-ui, sans-serif" },
  jakarta: { label: "Plus Jakarta Sans", css: '"Plus Jakarta Sans"', g: "Plus+Jakarta+Sans:wght@400;500;600;700", fb: "system-ui, sans-serif" },
  poppins: { label: "Poppins", css: '"Poppins"', g: "Poppins:wght@400;500;600;700", fb: "system-ui, sans-serif" },
  nunitosans: { label: "Nunito Sans", css: '"Nunito Sans"', g: "Nunito+Sans:wght@400;600;700", fb: "system-ui, sans-serif" },
  outfit: { label: "Outfit", css: '"Outfit"', g: "Outfit:wght@400;500;600", fb: "system-ui, sans-serif" },
  roboto: { label: "Roboto", css: '"Roboto"', g: "Roboto:wght@400;500;700", fb: "system-ui, sans-serif" },
  opensans: { label: "Open Sans", css: '"Open Sans"', g: "Open+Sans:wght@400;600;700", fb: "system-ui, sans-serif" },
  lora: { label: "Lora (serif)", css: '"Lora"', g: "Lora:wght@400;500;700", fb: "Georgia, serif" },
} as const;
export const THEME_DEFAULT: Theme = { accent: "#d92383", accent2: "#c01e73", bg: "#16181c", panel: "#202329", text: "#f2f5f2", fontHead: "montserrat", fontBody: "montserrat", mode: "light" };
export const THEME_PRESETS: { name: string; t: Partial<Theme> }[] = [
  { name: "Midhula brand (default)", t: { accent: "#d92383", accent2: "#c01e73", bg: "#16181c", panel: "#202329", text: "#f2f5f2" } },
  { name: "Aquarium green", t: { accent: "#159b58", accent2: "#087443", bg: "#0b1210", panel: "#111a16", text: "#ecf5ef" } },
  { name: "Ocean blue", t: { accent: "#0ea5e9", accent2: "#0369a1", bg: "#07111c", panel: "#0e1c2c", text: "#eef6ff" } },
  { name: "Deep teal", t: { accent: "#0f766e", accent2: "#115e59", bg: "#071513", panel: "#0d211e", text: "#ecf8f6" } },
  { name: "Natural freshwater", t: { accent: "#4d8f3a", accent2: "#33691e", bg: "#0e140c", panel: "#161f13", text: "#f0f6ec" } },
  { name: "Premium dark", t: { accent: "#e0b24a", accent2: "#b88a22", bg: "#0b0b0d", panel: "#141417", text: "#f5f3ee" } },
  { name: "Clean minimal", t: { accent: "#25252a", accent2: "#000000", bg: "#18181b", panel: "#222226", text: "#f4f4f5" } },
  { name: "Teal", t: { accent: "#14b8a6", accent2: "#0f766e", bg: "#08130f", panel: "#0f1f1a", text: "#effaf6" } },
  { name: "Sunset orange", t: { accent: "#f97316", accent2: "#c2410c", bg: "#120b09", panel: "#1e1411", text: "#fff3ec" } },
  { name: "Royal purple", t: { accent: "#8b5cf6", accent2: "#6d28d9", bg: "#0e0a18", panel: "#171126", text: "#f5f0ff" } },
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
  if (t.fontBody !== THEME_DEFAULT.fontBody) fam.push(BODY_FONTS[t.fontBody].g);
  return fam.length ? `https://fonts.googleapis.com/css2?${fam.map((f) => "family=" + f).join("&")}&display=swap` : null;
}
/** CSS variables for the theme. Same names the site stylesheet already uses. */
export function themeVars(t: Theme): Record<string, string> {
  return {
    "--g": t.accent, "--g-btn": t.accent, "--g-hover": t.accent2, "--grad": t.accent,
    "--ink": t.bg, "--panel": t.panel, "--panel2": mix(t.panel, t.text, 0.05), "--line": mix(t.panel, t.text, 0.14),
    "--fg": t.text, "--muted": mix(t.text, t.bg, 0.36), "--silver": mix(t.text, t.bg, 0.1), "--amber": mix(t.accent, "#ffffff", 0.18), "--magenta": t.accent,
    "--g-light": mix(t.panel, t.accent, 0.18),
    "--font-d": `${HEAD_FONTS[t.fontHead].css}, ${HEAD_FONTS[t.fontHead].fb}`, "--font-b": `${BODY_FONTS[t.fontBody].css}, ${BODY_FONTS[t.fontBody].fb}`,
  };
}
const css = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(";");
const lightVars = (t: Theme): Record<string, string> => ({ "--g": t.accent, "--g-btn": t.accent, "--g-hover": t.accent2, "--grad": t.accent, "--amber": t.accent2, "--magenta": t.accent, "--g-light": mix("#ffffff", t.accent, 0.16) });
/** Stylesheet text for the live site. Empty for the default theme. Light mode keeps white and soft grey; only the colours and fonts carry over. */
export function themeCss(t: Theme): string {
  const D = THEME_DEFAULT;
  const same = (Object.keys(D) as (keyof Theme)[]).filter((k) => k !== "mode").every((k) => t[k] === D[k]);
  if (same) return "";
  const v = themeVars(t), fonts = { "--font-d": v["--font-d"], "--font-b": v["--font-b"] };
  return `:root[data-theme]{${css(fonts)}}:root[data-theme="dark"]{${css(v)}}:root[data-theme="light"]{${css(lightVars(t))}}`;
}
/** Variables for the live preview in the admin. */
export function previewVars(t: Theme, light: boolean): Record<string, string> {
  const v = themeVars(t);
  return light ? { ...v, "--ink": "#f8fafc", "--panel": "#ffffff", "--panel2": "#f1f5f9", "--line": "#e2e8f0", "--fg": "#1e293b", "--muted": "#64748b", "--silver": "#334155", ...lightVars(t) } : v;
}

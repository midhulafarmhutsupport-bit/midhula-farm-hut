// Admin-panel appearance preferences. Stored in this browser only, and kept apart from the public website theme.
export type AdmMode = "light" | "dark" | "system";
export type AdmPrefs = { mode: AdmMode; accent: string; sidebar: "dark" | "light"; density: "comfortable" | "compact"; size: "s" | "m" | "l" };
export const ADM_KEY = "mfh-admin-prefs";
export const ADM_DEFAULT: AdmPrefs = { mode: "system", accent: "#D92383", sidebar: "dark", density: "comfortable", size: "m" };
export const ADM_ACCENTS: { name: string; hex: string }[] = [
  { name: "Magenta", hex: "#D92383" }, { name: "Blue", hex: "#3158D5" }, { name: "Green", hex: "#159B58" }, { name: "Charcoal", hex: "#4B5563" },
];
const HEX = /^#[0-9a-f]{6}$/i;
export function cleanPrefs(v: unknown): AdmPrefs {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, d = ADM_DEFAULT;
  return {
    mode: o.mode === "light" || o.mode === "dark" || o.mode === "system" ? o.mode : d.mode,
    accent: typeof o.accent === "string" && HEX.test(o.accent) ? o.accent : d.accent,
    sidebar: o.sidebar === "light" ? "light" : "dark",
    density: o.density === "compact" ? "compact" : "comfortable",
    size: o.size === "s" || o.size === "l" ? o.size : "m",
  };
}
export function readPrefs(): AdmPrefs {
  try { return cleanPrefs(JSON.parse(localStorage.getItem(ADM_KEY) || "null")); } catch { return ADM_DEFAULT; }
}
/** Writes the choices onto the .adm wrapper so every admin page follows them. */
export function applyPrefs(p: AdmPrefs, el: Element | null = document.querySelector(".adm")) {
  if (!el) return;
  const dark = p.mode === "dark" || (p.mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  el.setAttribute("data-adm-theme", dark ? "dark" : "light"); el.setAttribute("data-adm-mode", p.mode);
  el.setAttribute("data-adm-density", p.density); el.setAttribute("data-adm-size", p.size); el.setAttribute("data-adm-sidebar", p.sidebar);
  (el as HTMLElement).style.setProperty("--adm-accent", p.accent);
}
export function savePrefs(p: AdmPrefs) {
  try { localStorage.setItem(ADM_KEY, JSON.stringify(p)); } catch {}
  applyPrefs(p);
  window.dispatchEvent(new CustomEvent("adm-prefs", { detail: p }));
}
/** Inline script that runs before first paint so the wrong theme never flashes. */
export const ADM_BOOT = `(function(){try{var d=${JSON.stringify(ADM_DEFAULT)},o={};try{o=JSON.parse(localStorage.getItem("${ADM_KEY}")||"{}")||{}}catch(e){}var m=o.mode==="light"||o.mode==="dark"||o.mode==="system"?o.mode:d.mode,a=/^#[0-9a-f]{6}$/i.test(o.accent||"")?o.accent:d.accent,el=document.currentScript.parentElement,dk=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);el.setAttribute("data-adm-theme",dk?"dark":"light");el.setAttribute("data-adm-mode",m);el.setAttribute("data-adm-density",o.density==="compact"?"compact":"comfortable");el.setAttribute("data-adm-size",o.size==="s"||o.size==="l"?o.size:"m");el.setAttribute("data-adm-sidebar",o.sidebar==="light"?"light":"dark");el.style.setProperty("--adm-accent",a)}catch(e){}})();`;

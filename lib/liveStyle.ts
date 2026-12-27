// "Live now" badge: text, colour, animation and where it shows. Saved from Admin → Offers. Every value is checked.
export type LiveStyle = { on: boolean; text: string; color: string; anim: "pulse" | "glow" | "static"; where: "offers" | "bar" | "both"; maxM: number; maxD: number };
export const LIVE_DEFAULT: LiveStyle = { on: true, text: "Live now", color: "#159b58", anim: "pulse", where: "offers", maxM: 6, maxD: 9 };
export function cleanLive(raw: unknown): LiveStyle {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, D = LIVE_DEFAULT;
  const text = typeof r.text === "string" ? r.text.replace(/[<>]/g, "").trim().slice(0, 20) : "";
  return {
    on: r.on !== false, text: text || D.text,
    color: typeof r.color === "string" && /^#[0-9a-fA-F]{6}$/.test(r.color) ? r.color.toLowerCase() : D.color,
    anim: r.anim === "glow" || r.anim === "static" ? r.anim : "pulse",
    where: r.where === "bar" || r.where === "both" ? r.where : "offers",
    maxM: Math.max(1, Math.min(30, Math.round(Number(r.maxM)) || D.maxM)), maxD: Math.max(1, Math.min(30, Math.round(Number(r.maxD)) || D.maxD)),
  };
}

export type MixItem = { cat: string; n: number };
export type Aquarium = { cat: string; fish: string[]; mix: MixItem[]; count: number; catPics: Record<string, string>; speed: "slow" | "normal" | "fast" };
export const AQUARIUM_DEFAULT: Aquarium = { cat: "", fish: [], mix: [], count: 0, catPics: {}, speed: "normal" };
export const SPEED: Record<Aquarium["speed"], number> = { slow: 0.6, normal: 1, fast: 1.5 };
export function cleanAquarium(raw: unknown): Aquarium {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const n = Math.round(Number(o.count));
  return {
    cat: /^[A-Za-z0-9 _-]{0,40}$/.test(String(o.cat ?? "")) ? String(o.cat ?? "") : "",
    fish: (Array.isArray(o.fish) ? o.fish : []).map((s) => String(s)).filter((s) => /^[a-z0-9][a-z0-9-]{0,80}$/.test(s)).slice(0, 12),
    mix: (Array.isArray(o.mix) ? o.mix : []).map((m) => { const x = (m ?? {}) as Record<string, unknown>; return { cat: String(x.cat ?? ""), n: Math.min(6, Math.max(1, Math.round(Number(x.n)) || 1)) }; }).filter((m) => /^[A-Za-z0-9 _-]{1,40}$/.test(m.cat)).slice(0, 8),
    catPics: Object.fromEntries(Object.entries((o.catPics && typeof o.catPics === "object" ? o.catPics : {}) as Record<string, unknown>).filter(([k, v]) => /^[A-Za-z0-9 _-]{1,40}$/.test(k) && /^[a-z0-9][a-z0-9-]{0,80}$/.test(String(v))).slice(0, 30).map(([k, v]) => [k, String(v)])),
    count: [4, 6, 9].includes(n) ? n : 0,
    speed: o.speed === "slow" || o.speed === "fast" ? o.speed : "normal",
  };
}

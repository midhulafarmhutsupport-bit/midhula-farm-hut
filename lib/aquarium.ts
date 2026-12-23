export type Aquarium = { cat: string; fish: string[]; count: number; speed: "slow" | "normal" | "fast" };
export const AQUARIUM_DEFAULT: Aquarium = { cat: "", fish: [], count: 0, speed: "normal" };
export const SPEED: Record<Aquarium["speed"], number> = { slow: 0.6, normal: 1, fast: 1.5 };
export function cleanAquarium(raw: unknown): Aquarium {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const n = Math.round(Number(o.count));
  return {
    cat: /^[A-Za-z0-9 _-]{0,40}$/.test(String(o.cat ?? "")) ? String(o.cat ?? "") : "",
    fish: (Array.isArray(o.fish) ? o.fish : []).map((s) => String(s)).filter((s) => /^[a-z0-9][a-z0-9-]{0,80}$/.test(s)).slice(0, 12),
    count: [4, 6, 9].includes(n) ? n : 0,
    speed: o.speed === "slow" || o.speed === "fast" ? o.speed : "normal",
  };
}

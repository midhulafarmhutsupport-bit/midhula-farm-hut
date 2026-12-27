/** Two home sections: New Arrivals (newest products the owner added) and Customer Favourites (products the owner picks). Stored in settings.home_collections. */
export type Collection = { on: boolean; title: string; sub: string; limit: number; cta: string; href: string };
export type Collections = { arrivals: Collection; favs: Collection & { slugs: string[] } };

export const COLLECTIONS_DEFAULT: Collections = {
  arrivals: { on: true, title: "New Arrivals", sub: "Just added to the farm.", limit: 4, cta: "View all", href: "#shop" },
  favs: { on: true, title: "Customer Favourites", sub: "Hand-picked by the farm.", limit: 4, cta: "Explore Collection", href: "#shop", slugs: [] },
};
const txt = (v: unknown, d: string, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : d);
const link = (v: unknown, d: string) => (typeof v === "string" && /^(#[\w-]{1,40}|\/[\w\-/]{0,80}|https:\/\/[^\s]{4,200})$/.test(v.trim()) ? v.trim() : d);
function one(v: unknown, d: Collection): Collection {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const n = Math.round(Number(o.limit));
  return { on: o.on === undefined ? d.on : o.on === true, title: txt(o.title, d.title, 60), sub: typeof o.sub === "string" ? o.sub.trim().slice(0, 120) : d.sub, limit: n >= 1 && n <= 12 ? n : d.limit, cta: txt(o.cta, d.cta, 30), href: link(o.href, d.href) };
}
export function cleanCollections(raw: unknown): Collections {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const f = (o.favs && typeof o.favs === "object" ? o.favs : {}) as Record<string, unknown>;
  const slugs = Array.isArray(f.slugs) ? Array.from(new Set(f.slugs.filter((s): s is string => typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,80}$/.test(s)))).slice(0, 12) : [];
  return { arrivals: one(o.arrivals, COLLECTIONS_DEFAULT.arrivals), favs: { ...one(o.favs, COLLECTIONS_DEFAULT.favs), slugs } };
}

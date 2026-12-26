import { SOCIAL } from "./social";
export type SocialKey = "instagram" | "youtube" | "facebook" | "threads";
export type SocialItem = { url: string; count: string };
export type Credit = { on: boolean; lead: string; name: string; url: string };
export type Group = { on: boolean; url: string };
export type SocialCfg = Record<SocialKey, SocialItem> & { posts: string; credit: Credit; group: Group };
/** Only a real WhatsApp group invite address is accepted. */
export const GROUP_RE = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,40}$/;
export const GROUP_DEFAULT: Group = { on: true, url: "https://chat.whatsapp.com/Epiw5ooUKa93PlulNhQ05l" };
export const CREDIT_DEFAULT: Credit = { on: true, lead: "Website Designed & Developed by", name: "Zoraak Technologies", url: "https://www.ZoraakTechnologies.com" };
export const SOCIAL_KEYS: SocialKey[] = ["instagram", "youtube", "facebook", "threads"];
export const SOCIAL_LABEL: Record<SocialKey, string> = { instagram: "Instagram", youtube: "YouTube", facebook: "Facebook", threads: "Threads" };
export const SOCIAL_NOUN: Record<SocialKey, string> = { instagram: "followers", youtube: "subscribers", facebook: "followers", threads: "followers" };
export const SOCIAL_CTA: Record<SocialKey, string> = { instagram: "Follow on Instagram", youtube: "Subscribe on YouTube", facebook: "Follow on Facebook", threads: "Follow on Threads" };
/** Address must be on the platform's own site. */
export const SOCIAL_HOST: Record<SocialKey, RegExp> = {
  instagram: /^https:\/\/(www\.)?instagram\.com\/\S+$/i,
  youtube: /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+$/i,
  facebook: /^https:\/\/(www\.|m\.|web\.)?(facebook\.com|fb\.com|fb\.me)\/\S+$/i,
  threads: /^https:\/\/(www\.)?threads\.(net|com)\/\S+$/i,
};
export const COUNT_RE = /^[0-9][0-9.,]*\s?[KkMm]?\+?$/;
/** Starting values are the farm's own links and the numbers the site already showed. Admin → Settings changes them. */
export const SOCIAL_DEFAULT: SocialCfg = {
  instagram: { url: SOCIAL.instagram, count: "28.7K+" }, youtube: { url: SOCIAL.youtube, count: "75K+" },
  facebook: { url: SOCIAL.facebook, count: "" }, threads: { url: SOCIAL.threads, count: "" }, posts: "1,560+", credit: CREDIT_DEFAULT, group: GROUP_DEFAULT,
};
const T = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>"]/g, "").trim().slice(0, n);
export function cleanSocial(raw: unknown, legacyYoutube?: string | null): SocialCfg {
  const o = (raw && typeof raw === "object" ? raw : null) as Record<string, unknown> | null;
  const out = {} as SocialCfg;
  for (const k of SOCIAL_KEYS) {
    const base = SOCIAL_DEFAULT[k], x = (o?.[k] ?? null) as Record<string, unknown> | null;
    const fallbackUrl = k === "youtube" && legacyYoutube ? legacyYoutube : base.url;
    const url = x ? T(x.url, 300) : fallbackUrl, count = x ? T(x.count, 12) : base.count;
    out[k] = { url: SOCIAL_HOST[k].test(url) ? url : "", count: COUNT_RE.test(count) ? count : "" };
  }
  const posts = o ? T(o.posts, 12) : SOCIAL_DEFAULT.posts;
  out.posts = COUNT_RE.test(posts) ? posts : "";
  const c = (o?.credit ?? null) as Record<string, unknown> | null, url = c ? T(c.url, 300) : "";
  out.credit = c ? { on: c.on !== false, lead: T(c.lead, 60) || CREDIT_DEFAULT.lead, name: T(c.name, 60) || CREDIT_DEFAULT.name, url: /^https:\/\/\S+$/.test(url) ? url : CREDIT_DEFAULT.url } : CREDIT_DEFAULT;
  const g = (o?.group ?? null) as Record<string, unknown> | null, gu = g ? T(g.url, 200).split("?")[0] : GROUP_DEFAULT.url;
  out.group = g ? { on: g.on !== false && GROUP_RE.test(gu), url: GROUP_RE.test(gu) ? gu : "" } : GROUP_DEFAULT;
  return out;
}

import { offerImageUrl } from "./offerTypes";
import { reelVideoUrl } from "./supabase/env";

export type Placement = "bar" | "banner" | "home" | "updates" | "popup" | "product";
export const PLACEMENTS: [Placement, string, string][] = [
  ["updates", "Updates page", "The full list at /updates"],
  ["home", "Homepage section", "A section with the latest updates"],
  ["banner", "Homepage banner", "One promo banner under the header"],
  ["bar", "Moving bar", "Added to the moving bar at the top"],
  ["popup", "Popup", "Shown once per visit, easy to close"],
  ["product", "Product page", "Shown on the product it belongs to"],
];
export type UpdateRow = {
  id: string; slug: string; kind: "post" | "video"; title: string; excerpt: string; body: string; images: string[]; video_path: string | null;
  product_slug: string | null; status: "draft" | "published" | "unpublished"; publish_at: string | null; expires_at: string | null; priority: number; featured: boolean;
  placements: Placement[]; show_desktop: boolean; show_mobile: boolean; link_kind: "none" | "whatsapp" | "url"; link_url: string | null; link_label: string; created_at: string; updated_at: string;
};
export type PublicUpdate = { id: string; slug: string; kind: "post" | "video"; title: string; excerpt: string; body: string; images: string[]; video: string | null; productSlug: string | null; date: string; priority: number; featured: boolean; placements: Placement[]; desktop: boolean; mobile: boolean; linkKind: "none" | "whatsapp" | "url"; linkUrl: string | null; linkLabel: string };
export type UState = "draft" | "scheduled" | "live" | "expired" | "unpublished";
/** One place that decides what state a post is in, for the admin list and for the public website. */
export function stateOf(u: Pick<UpdateRow, "status" | "publish_at" | "expires_at">, now = Date.now()): UState {
  if (u.status === "draft") return "draft";
  if (u.status === "unpublished") return "unpublished";
  if (u.publish_at && Date.parse(u.publish_at) > now) return "scheduled";
  if (u.expires_at && Date.parse(u.expires_at) <= now) return "expired";
  return "live";
}
export const toPublic = (r: UpdateRow): PublicUpdate => ({
  id: r.id, slug: r.slug, kind: r.kind, title: r.title, excerpt: r.excerpt, body: r.body,
  images: (r.images ?? []).map((n) => offerImageUrl(n)).filter((x): x is string => !!x), video: reelVideoUrl(r.video_path) ?? null,
  productSlug: r.product_slug, date: r.publish_at ?? r.created_at, priority: r.priority, featured: r.featured, placements: r.placements ?? [],
  desktop: r.show_desktop, mobile: r.show_mobile, linkKind: r.link_kind, linkUrl: r.link_url, linkLabel: r.link_label,
});

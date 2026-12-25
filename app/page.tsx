import { offerImageUrl } from "@/lib/offerTypes";
import Home from "@/components/Home";
import type { Metadata } from "next";
export const metadata: Metadata = { alternates: { canonical: "/" } };
import { loadPhotos, loadBackdrop, loadGallery } from "@/lib/photos";
import { getContent } from "@/lib/content";
import { getReviews } from "@/lib/reviews";
import { publicPages } from "@/lib/pages";
import { popularity } from "@/lib/rank";
import { reelVideoUrl } from "@/lib/supabase/env";
import { publicBlocks } from "@/lib/blocks.server";
import { liveOffers } from "@/lib/offers";
import { publicReels } from "@/lib/reels";
import { publicUpdates } from "@/lib/updates";
import { publicPosts, coverUrl, postDate, readMins } from "@/lib/blog";

export const revalidate = 60; // admin edits show on the public site within about a minute

export default async function Page() {
  const [{ products, settings, categories }, reviews, pg, rank, reels, blocks, off, posts, updates] = await Promise.all([getContent(), getReviews(), publicPages(), popularity(), publicReels(), publicBlocks(), liveOffers(), publicPosts(3), publicUpdates(12)]);
  const hid = settings.hiddenMedia, shown = { photos: Object.fromEntries(Object.entries(loadPhotos()).filter(([k, v]) => !hid[k]?.includes(v.src))), gallery: Object.fromEntries(Object.entries(loadGallery()).map(([k, l]) => [k, l.filter((s) => !hid[k]?.includes(s))])) };
  return <Home updates={updates} posts={posts.map((x) => ({ slug: x.slug, title: x.title, excerpt: x.excerpt, cover: coverUrl(x.cover_path), category: x.category, date: postDate(x.published_at), mins: readMins(x.body) }))} offers={off.offers} blocks={blocks} reels={reels.map((r) => ({ id: r.id, code: r.code, kind: r.kind, title: r.title, slugs: r.slugs, names: r.names, video: reelVideoUrl(r.video) ?? null, description: r.description, thumb: offerImageUrl(r.thumb) ?? null, tags: r.tags, waOn: r.waOn, waText: r.waText }))} rank={rank} products={products} categories={categories} photos={shown.photos} bg={loadBackdrop()} gallery={shown.gallery} settings={settings} reviews={reviews} pages={pg.filter((x) => x.in_footer).map(({ slug, title }) => ({ slug, title }))} />;
}

import Home from "@/components/Home";
import { loadPhotos, loadBackdrop, loadGallery } from "@/lib/photos";
import { getContent } from "@/lib/content";
import { getReviews } from "@/lib/reviews";
import { publicPages } from "@/lib/pages";
import { popularity } from "@/lib/rank";
import { reelVideoUrl } from "@/lib/supabase/env";
import { publicBlocks } from "@/lib/blocks.server";
import { liveOffers } from "@/lib/offers";
import { publicReels } from "@/lib/reels";

export const revalidate = 60; // admin edits show on the public site within about a minute

export default async function Page() {
  const [{ products, settings, categories }, reviews, pg, rank, reels, blocks, off] = await Promise.all([getContent(), getReviews(), publicPages(), popularity(), publicReels(), publicBlocks(), liveOffers()]);
  return <Home offers={off.offers} blocks={blocks} reels={reels.map((r) => ({ id: r.id, code: r.code, kind: r.kind, title: r.title, slugs: r.slugs, names: r.names, video: reelVideoUrl(r.video) ?? null }))} rank={rank} products={products} categories={categories} photos={loadPhotos()} bg={loadBackdrop()} gallery={loadGallery()} settings={settings} reviews={reviews} pages={pg.filter((x) => x.in_footer).map(({ slug, title }) => ({ slug, title }))} />;
}

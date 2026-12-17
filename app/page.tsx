import Home from "@/components/Home";
import { loadPhotos, loadBackdrop, loadGallery } from "@/lib/photos";
import { getContent } from "@/lib/content";
import { getReviews } from "@/lib/reviews";
import { publicPages } from "@/lib/pages";
import { popularity } from "@/lib/rank";
import { reelVideoUrl } from "@/lib/supabase/env";
import { publicReels } from "@/lib/reels";

export const revalidate = 60; // admin edits show on the public site within about a minute

export default async function Page() {
  const [{ products, settings, categories }, reviews, pg, rank, reels] = await Promise.all([getContent(), getReviews(), publicPages(), popularity(), publicReels()]);
  return <Home reels={reels.map((r) => ({ id: r.id, code: r.code, kind: r.kind, title: r.title, slugs: r.slugs, names: r.names, video: reelVideoUrl(r.video) ?? null }))} rank={rank} products={products} categories={categories} photos={loadPhotos()} bg={loadBackdrop()} gallery={loadGallery()} settings={settings} reviews={reviews} pages={pg.filter((x) => x.in_footer).map(({ slug, title }) => ({ slug, title }))} />;
}

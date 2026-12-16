import Home from "@/components/Home";
import { loadPhotos, loadBackdrop, loadGallery } from "@/lib/photos";
import { getContent } from "@/lib/content";
import { getReviews } from "@/lib/reviews";
import { publicPages } from "@/lib/pages";
import { publicReels, publicBlogs } from "@/lib/editorial";

export const revalidate = 60; // admin edits show on the public site within about a minute

export default async function Page() {
  const [{ products, settings, categories }, reviews, pg, reels, blogPosts] = await Promise.all([getContent(), getReviews(), publicPages(), publicReels(), publicBlogs()]);
  return <Home products={products} categories={categories} photos={loadPhotos()} bg={loadBackdrop()} gallery={loadGallery()} settings={settings} reviews={reviews} reels={reels} blogPosts={blogPosts} pages={pg.filter((x) => x.in_footer).map(({ slug, title }) => ({ slug, title }))} />;
}

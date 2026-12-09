import Home from "@/components/Home";
import { loadPhotos, loadBackdrop, loadGallery } from "@/lib/photos";
import { getContent } from "@/lib/content";

export const revalidate = 60; // admin edits show on the public site within about a minute

export default async function Page() {
  const { products, settings, categories } = await getContent();
  return <Home products={products} categories={categories} photos={loadPhotos()} bg={loadBackdrop()} gallery={loadGallery()} settings={settings} />;
}

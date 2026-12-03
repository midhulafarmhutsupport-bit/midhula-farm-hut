import Home from "@/components/Home";
import { loadPhotos, loadBackdrop, loadGallery } from "@/lib/photos";
import { SETTINGS } from "@/lib/settings";

export default function Page() {
  return <Home photos={loadPhotos()} bg={loadBackdrop()} gallery={loadGallery()} settings={SETTINGS} />;
}

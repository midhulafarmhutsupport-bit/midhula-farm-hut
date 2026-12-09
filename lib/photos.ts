import manifest from "./manifest.generated.json";

export type Photo = { src: string; left: boolean };
// Photos live in /public: photos/<fish-slug>.webp (swimming cut-out; add "-left" if the fish faces left) and gallery/<fish-slug>-1.jpg, -2.jpg ...
// scripts/gen-manifest.mjs lists them at build time (npm run build runs it first).
export const loadPhotos = (): Record<string, Photo> => manifest.photos as Record<string, Photo>;
export const loadBackdrop = (): string | null => manifest.backdrop;
// Every gallery photo per fish. A gallery is shown on the site only when a fish has 2 or more photos in total.
export const loadGalleryAll = (): Record<string, string[]> => manifest.gallery as Record<string, string[]>;
export const loadGallery = (): Record<string, string[]> => manifest.gallery as Record<string, string[]>;

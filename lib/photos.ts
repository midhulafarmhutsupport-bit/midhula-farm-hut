import fs from "node:fs";
import path from "node:path";
import { slugify } from "./data";

export type Photo = { src: string; left: boolean };
// Drop a transparent PNG/WebP (fish side view) into public/photos named after the fish, e.g. red-tuxedo.png.
// Add "-left" if the fish faces left, e.g. red-tuxedo-left.png. Photos are picked up at build time.
export function loadPhotos(): Record<string, Photo> {
  const dir = path.join(process.cwd(), "public", "photos");
  const out: Record<string, Photo> = {};
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^(.*?)(-left)?\.(png|webp|avif)$/i);
    if (!m) continue;
    out[slugify(m[1])] = { src: "/photos/" + f, left: !!m[2] };
  }
  return out;
}

// Optional: put a photo of an EMPTY planted tank at public/tank-bg.jpg (or .webp/.png, 1200x520 or wider) and it replaces the painted scene.
export function loadBackdrop(): string | null {
  const dir = path.join(process.cwd(), "public");
  for (const n of ["tank-bg.jpg", "tank-bg.jpeg", "tank-bg.webp", "tank-bg.png"]) if (fs.existsSync(path.join(dir, n))) return "/" + n;
  return null;
}

// Extra photos per fish for the product gallery: public/gallery/<fish-slug>-1.jpg, -2.jpg ... (any number).
// A gallery shows only when a fish has 2 or more photos.
export function loadGallery(): Record<string, string[]> {
  const dir = path.join(process.cwd(), "public", "gallery");
  const tmp: Record<string, { n: number; src: string }[]> = {};
  if (!fs.existsSync(dir)) return {};
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^(.*)-(\d+)\.(jpe?g|png|webp|avif)$/i);
    if (!m) continue;
    (tmp[slugify(m[1])] ||= []).push({ n: +m[2], src: "/gallery/" + f });
  }
  const out: Record<string, string[]> = {};
  for (const k of Object.keys(tmp)) if (tmp[k].length >= 2) out[k] = tmp[k].sort((a, b) => a.n - b.n).map((x) => x.src);
  return out;
}

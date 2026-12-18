// Shared rules for photos and videos on reviews.
export type RMedia = { p: string; t: "image" | "video" };
export const IMG_EXT = ["webp", "jpg", "png"] as const;
export const VID_EXT = ["mp4", "webm", "mov"] as const;
export const MEDIA_PATH = /^(p|a)\/[0-9a-f]{32}\.(webp|jpg|png|mp4|webm|mov)$/;
export const kindOf = (p: string): "image" | "video" => (/\.(mp4|webm|mov)$/.test(p) ? "video" : "image");
export const MAX_IMAGES = 3, MAX_VIDEOS = 1, MAX_VIDEO_MB = 20;
export const mediaUrl = (p: string) => `${(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim()}/storage/v1/object/public/review-media/${p}`;

/** Does the start of the file really look like the type its name says? (Stops other files being sent as pictures or videos.) */
export function looksRight(path: string, b: Uint8Array): boolean {
  const ext = path.split(".").pop();
  const s = (from: number, t: string) => t.split("").every((c, i) => b[from + i] === c.charCodeAt(0));
  if (ext === "jpg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === "png") return b[0] === 0x89 && s(1, "PNG");
  if (ext === "webp") return s(0, "RIFF") && s(8, "WEBP");
  if (ext === "mp4" || ext === "mov") return s(4, "ftyp");
  if (ext === "webm") return b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
  return false;
}

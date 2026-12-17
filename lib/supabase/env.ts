export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
export const SUPABASE_ANON = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
export const hasAuthEnv = () => !!(SUPABASE_URL && SUPABASE_ANON);
export const reelVideoUrl = (path: string | null | undefined) =>
  path && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/reel-videos/${path}` : undefined;
// Public URL of an uploaded product photo (bucket is public-read, admin-write).
export const imageUrl = (path: string | null | undefined) =>
  path && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/product-images/${path}` : undefined;

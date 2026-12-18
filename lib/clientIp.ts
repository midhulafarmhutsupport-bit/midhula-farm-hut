import { createHash } from "node:crypto";
/** A one-way hash of the visitor's address, used only to limit how often one person can send things. The address itself is never stored. */
export function ipHash(req: Request, purpose: string) {
  const fwd = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const salt = process.env.LEAD_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return createHash("sha256").update(purpose + salt + fwd).digest("hex").slice(0, 32);
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin"), host = req.headers.get("host");
  if (!origin) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}

import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

// Server-only client with the service key. It bypasses row level security, so it is used ONLY for
// reading public catalogue data and writing visitor leads. It is never imported by client components.
export function serviceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(); // stray spaces from copy-paste are ignored
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

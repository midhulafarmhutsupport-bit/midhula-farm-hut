import "server-only";
import { serviceClient } from "@/lib/supabase/service";

const jwtRole = (k: string) => { try { return JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()).role as string; } catch { return ""; } };

// Explains in plain words why the website cannot use the database. Never prints the key itself.
export async function diagnose(): Promise<{ ok: boolean; lines: string[] }> {
  const lines: string[] = [];
  const raw = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const k = raw.trim();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) lines.push("NEXT_PUBLIC_SUPABASE_URL is missing in this deployment.");
  if (!raw) {
    lines.push("SUPABASE_SERVICE_ROLE_KEY is not set in this deployment. In Vercel check the name is spelled exactly like that, that Production is ticked, then Redeploy.");
  } else {
    if (k !== raw) lines.push("The key has a space or line break at the start or end. Delete it in Vercel and paste it again.");
    if (k.startsWith("sb_publishable_")) lines.push("That is the PUBLISHABLE key. This variable needs the SECRET key (starts with sb_secret_) from Supabase → Project Settings → API Keys → Secret keys.");
    else if (k.startsWith("sb_secret_")) lines.push("Key type: secret key (correct).");
    else if (k.split(".").length === 3) {
      const role = jwtRole(k);
      lines.push(role === "service_role" ? "Key type: legacy service_role key (correct)." : `Key type: legacy key with role "${role || "unknown"}". It must be the service_role key, not the anon key.`);
    } else lines.push("The value does not look like a Supabase key. It should start with sb_secret_ (or be the long legacy service_role key).");
  }
  const svc = serviceClient();
  if (!svc) return { ok: false, lines };
  const r = await svc.from("settings").select("id").eq("id", 1).maybeSingle();
  if (r.error) { lines.push(`Supabase answered with an error: ${r.error.message}${r.error.code ? " (" + r.error.code + ")" : ""}`); return { ok: false, lines }; }
  if (!r.data) { lines.push("Connected, but the settings row is missing. Run supabase/admin.sql again."); return { ok: false, lines }; }
  return { ok: true, lines };
}

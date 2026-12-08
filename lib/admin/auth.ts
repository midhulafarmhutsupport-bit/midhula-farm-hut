import "server-only";
import { redirect } from "next/navigation";
import { userClient } from "@/lib/supabase/server";
import { hasAuthEnv } from "@/lib/supabase/env";

export type Admin = { id: string; email: string; role: "owner" | "staff" };

// Every admin page and every admin action calls this first. The database re-checks with row level security.
export async function requireAdmin(opts: { owner?: boolean } = {}): Promise<Admin> {
  if (!hasAuthEnv()) redirect("/admin/login");
  const sb = userClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/admin/login");
  const { data: row } = await sb.from("admin_users").select("role").eq("user_id", data.user.id).maybeSingle();
  if (!row) { await sb.auth.signOut(); redirect("/admin/login?e=noaccess"); }
  if (process.env.ADMIN_REQUIRE_MFA === "1") {
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") redirect(aal?.nextLevel === "aal2" ? "/admin/login?mfa=1" : "/admin/mfa");
  }
  if (opts.owner && row.role !== "owner") redirect("/admin?e=owner");
  return { id: data.user.id, email: data.user.email ?? "", role: row.role };
}

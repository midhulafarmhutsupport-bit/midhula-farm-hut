import { redirect } from "next/navigation";
import MfaEnroll from "@/components/MfaEnroll";
import { userClient } from "@/lib/supabase/server";

export default async function Mfa() {
  const { data } = await userClient().auth.getUser();
  if (!data.user) redirect("/admin/login");
  const { data: a } = await userClient().from("admin_users").select("role").eq("user_id", data.user.id).maybeSingle();
  if (!a) redirect("/admin/login?e=noaccess");
  return <div className="adm-login"><h1>Two-step sign-in</h1><p>Adds a 6-digit code from your phone on top of the password, so a stolen password alone cannot open the panel.</p><MfaEnroll /></div>;
}

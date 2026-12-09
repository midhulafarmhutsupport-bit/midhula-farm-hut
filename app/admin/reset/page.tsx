import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ResetForm } from "@/components/AuthForms";
import { userClient } from "@/lib/supabase/server";

export default async function Reset() {
  const { data } = await userClient().auth.getUser();
  if (!data.user || cookies().get("mfh_recovery")?.value !== "1") redirect("/admin/login?e=link");
  return (
    <div className="adm-login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Midhula Farm Hut" width={72} height={72} className="adm-logo" />
      <h1>Choose a new password</h1>
      <p className="adm-muted" style={{ textAlign: "center", marginBottom: 16 }}>For {data.user.email}</p>
      <ResetForm />
    </div>
  );
}

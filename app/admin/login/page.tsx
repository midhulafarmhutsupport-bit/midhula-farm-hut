import LoginForm from "@/components/LoginForm";
import { hasAuthEnv } from "@/lib/supabase/env";

export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string; mfa?: string; ok?: string }> }) {
  const params = await searchParams;
  return (
    <div className="adm-login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Midhula Farm Hut" width={72} height={72} className="adm-logo" />
      <h1>Midhula Farm Hut</h1>
      <p className="adm-muted" style={{ textAlign: "center", marginBottom: 16 }}>Admin panel sign in</p>
      {!hasAuthEnv() && <div className="adm-msg err">Not connected yet. Add the Supabase keys on Vercel (see ADMIN-SETUP.md).</div>}
      {params.e === "noaccess" && <div className="adm-msg err">This account is not allowed in the admin panel.</div>}
      {params.e === "link" && <div className="adm-msg err">That reset link has expired or was already used. Ask for a new one.</div>}
      {params.ok && <div className="adm-msg ok">{params.ok}</div>}
      <LoginForm mfa={params.mfa === "1"} />
    </div>
  );
}

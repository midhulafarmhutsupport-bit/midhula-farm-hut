import LoginForm from "@/components/LoginForm";
import { hasAuthEnv } from "@/lib/supabase/env";

export default async function Login(props: { searchParams: Promise<{ e?: string; mfa?: string; ok?: string }> }) {
  const searchParams = await props.searchParams;
  return (
    <div className="adm-login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Midhula Farm Hut" width={72} height={72} className="adm-logo" />
      <h1>Midhula Farm Hut</h1>
      <p className="adm-muted" style={{ textAlign: "center", marginBottom: 16 }}>Admin panel sign in</p>
      {!hasAuthEnv() && <div className="adm-msg err">Not connected yet. Add the Supabase keys on Vercel (see ADMIN-SETUP.md).</div>}
      {searchParams.e === "noaccess" && <div className="adm-msg err">This account is not allowed in the admin panel.</div>}
      {searchParams.e === "link" && <div className="adm-msg err">That reset link has expired or was already used. Ask for a new one.</div>}
      {searchParams.ok && <div className="adm-msg ok">{searchParams.ok}</div>}
      <LoginForm mfa={searchParams.mfa === "1"} />
    </div>
  );
}

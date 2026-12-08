import LoginForm from "@/components/LoginForm";
import { hasAuthEnv } from "@/lib/supabase/env";

export default function Login({ searchParams }: { searchParams: { e?: string; mfa?: string } }) {
  return (
    <div className="adm-login">
      <h1>Midhula admin</h1>
      {!hasAuthEnv() && <div className="adm-msg err">Not connected yet. Add the Supabase keys on Vercel (see README).</div>}
      {searchParams.e === "noaccess" && <div className="adm-msg err">This account is not allowed in the admin panel.</div>}
      <LoginForm mfa={searchParams.mfa === "1"} />
    </div>
  );
}

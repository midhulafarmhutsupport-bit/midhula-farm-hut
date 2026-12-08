"use client";
import { useFormState, useFormStatus } from "react-dom";
import { login, verifyMfa } from "@/app/admin/actions";

function Go({ children }: { children: string }) { const { pending } = useFormStatus(); return <button type="submit" disabled={pending}>{pending ? "Please wait…" : children}</button>; }

export default function LoginForm({ mfa }: { mfa: boolean }) {
  const [st, act] = useFormState(mfa ? verifyMfa : login, {} as { error?: string });
  return (
    <form action={act} className="adm-card" autoComplete="on">
      {mfa ? (
        <><label htmlFor="code">6-digit code from your authenticator app</label><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} required autoFocus /></>
      ) : (
        <><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required style={{ width: "100%" }} />
          <label htmlFor="pw">Password</label><input id="pw" name="password" type="password" autoComplete="current-password" required style={{ width: "100%" }} /></>
      )}
      {st.error && <p className="adm-msg err" role="alert" style={{ marginTop: 12 }}>{st.error}</p>}
      <p><Go>{mfa ? "Verify" : "Sign in"}</Go></p>
    </form>
  );
}

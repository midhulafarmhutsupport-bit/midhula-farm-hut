"use client";
import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { changePassword, forgotPassword, setNewPassword } from "@/app/admin/actions";

type St = { ok?: string; error?: string };
function Go({ children }: { children: string }) { const { pending } = useFormStatus(); return <button type="submit" disabled={pending}>{pending ? "Please wait…" : children}</button>; }
function Note({ st }: { st: St }) {
  return <>{st.error && <p className="adm-msg err" role="alert">{st.error}</p>}{st.ok && <p className="adm-msg ok" role="status">{st.ok}</p>}</>;
}
function PwField({ id, name, label, show, auto }: { id: string; name: string; label: string; show: boolean; auto: string }) {
  return <><label htmlFor={id}>{label}</label><input id={id} name={name} type={show ? "text" : "password"} autoComplete={auto} required minLength={name === "current" ? 1 : 12} maxLength={72} style={{ width: "100%" }} /></>;
}
const Hint = () => <p className="adm-muted">At least 12 characters. A few words with numbers works well, for example <i>BlueGuppy-Tank-2026</i>. Do not reuse a password from another site.</p>;

export function ForgotForm() {
  const [st, act] = useFormState(forgotPassword, {} as St);
  return (
    <form action={act} className="adm-card">
      <label htmlFor="fe">Your admin email</label>
      <input id="fe" name="email" type="email" autoComplete="username" required style={{ width: "100%" }} />
      <Note st={st} />
      <p><Go>Send reset link</Go></p>
    </form>
  );
}

export function ResetForm() {
  const [st, act] = useFormState(setNewPassword, {} as St);
  const [show, setShow] = useState(false);
  return (
    <form action={act} className="adm-card">
      <PwField id="np" name="password" label="New password" show={show} auto="new-password" />
      <PwField id="cp" name="confirm" label="Type it again" show={show} auto="new-password" />
      <label className="inl" style={{ marginTop: 10 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show passwords</label>
      <Hint /><Note st={st} />
      <p><Go>Save new password</Go></p>
    </form>
  );
}

export function ChangeForm() {
  const [st, act] = useFormState(changePassword, {} as St);
  const [show, setShow] = useState(false);
  return (
    <form action={act} className="adm-card">
      <PwField id="op" name="current" label="Current password" show={show} auto="current-password" />
      <PwField id="n1" name="password" label="New password" show={show} auto="new-password" />
      <PwField id="n2" name="confirm" label="New password again" show={show} auto="new-password" />
      <label className="inl" style={{ marginTop: 10 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show passwords</label>
      <Hint /><Note st={st} />
      <p><Go>Change password</Go></p>
    </form>
  );
}

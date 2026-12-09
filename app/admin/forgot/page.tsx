import { ForgotForm } from "@/components/AuthForms";

export default function Forgot() {
  return (
    <div className="adm-login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Midhula Farm Hut" width={72} height={72} className="adm-logo" />
      <h1>Forgot password</h1>
      <p className="adm-muted" style={{ textAlign: "center", marginBottom: 16 }}>We will email you a link to choose a new password.</p>
      <ForgotForm />
      <p style={{ textAlign: "center" }}><a href="/admin/login">Back to sign in</a></p>
      <p className="adm-muted" style={{ textAlign: "center" }}>No email arriving? Ask the owner to set a new password for you in the admin panel (Team page).</p>
    </div>
  );
}

import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import { ChangeForm } from "@/components/AuthForms";

export default async function Account() {
  const me = await requireAdmin();
  return (
    <AdminShell me={me}>
      <h1>Account</h1>
      <div className="adm-card">
        <b>{me.email}</b> <span className="adm-pill">{me.role}</span>
        <p className="adm-muted" style={{ marginTop: 8 }}>{me.role === "owner" ? "Owners can manage the team and settings." : "Staff can manage products and leads."}</p>
      </div>
      <h2>Change password</h2>
      <ChangeForm />
      <h2>Two-step sign-in</h2>
      <div className="adm-card">
        <p>Adds a 6-digit code from your phone on top of the password.</p>
        <p><a className="btn" href="/admin/mfa">Set up authenticator app</a></p>
      </div>
    </AdminShell>
  );
}

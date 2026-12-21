import { logout } from "@/app/admin/actions";
import type { Admin } from "@/lib/admin/auth";
import AdminChrome from "./admin/AdminChrome";
import AdminGuard from "./admin/AdminGuard";
import AdminProgress from "./AdminProgress";

export default function AdminShell({ me, msg, children }: { me: Admin; msg?: { ok?: string; err?: string }; children: React.ReactNode }) {
  return (
    <>
      <AdminProgress stamp={Date.now()} />
      <AdminGuard />
      <AdminChrome owner={me.role === "owner"} email={me.email} role={me.role} signOut={<form action={logout}><button className="sec" type="submit"><span>Sign out</span></button></form>}>
        {msg?.ok && <div className="adm-msg ok" role="status">{msg.ok}</div>}
        {msg?.err && <div className="adm-msg err" role="alert">{msg.err}</div>}
        {children}
      </AdminChrome>
    </>
  );
}

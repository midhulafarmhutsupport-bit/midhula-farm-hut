import { logout } from "@/app/admin/actions";
import type { Admin } from "@/lib/admin/auth";

export default function AdminShell({ me, msg, children }: { me: Admin; msg?: { ok?: string; err?: string }; children: React.ReactNode }) {
  return (
    <>
      <div className="adm-top">
        <b>Midhula admin</b>
        <a href="/admin">Dashboard</a><a href="/admin/products">Products</a><a href="/admin/leads">Leads</a>
        {me.role === "owner" && <a href="/admin/settings">Settings</a>}
        <a href="/" target="_blank" rel="noreferrer">View site</a>
        <form action={logout}><small>{me.email} ({me.role}) </small><button className="sec" type="submit">Sign out</button></form>
      </div>
      <main className="adm-main">
        {msg?.ok && <div className="adm-msg ok" role="status">{msg.ok}</div>}
        {msg?.err && <div className="adm-msg err" role="alert">{msg.err}</div>}
        {children}
      </main>
    </>
  );
}

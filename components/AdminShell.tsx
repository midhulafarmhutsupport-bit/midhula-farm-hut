import { logout } from "@/app/admin/actions";
import type { Admin } from "@/lib/admin/auth";
import AdminNav from "./AdminNav";
import AdminProgress from "./AdminProgress";

export default function AdminShell({ me, msg, children }: { me: Admin; msg?: { ok?: string; err?: string }; children: React.ReactNode }) {
  return (
    <>
      <AdminProgress stamp={Date.now()} />
      <header className="adm-top">
        <a className="adm-brand" href="/admin">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" width={38} height={38} />
          <span><b>Midhula Farm Hut</b><small>Admin panel</small></span>
        </a>
        <AdminNav owner={me.role === "owner"} />
        <div className="adm-user">
          <a href="/" target="_blank" rel="noreferrer">View site ↗</a>
          <span className="adm-who" title={me.email}>{me.email} · {me.role}</span>
          <form action={logout}><button className="sec" type="submit">Sign out</button></form>
        </div>
      </header>
      <main className="adm-main">
        {msg?.ok && <div className="adm-msg ok" role="status">{msg.ok}</div>}
        {msg?.err && <div className="adm-msg err" role="alert">{msg.err}</div>}
        {children}
      </main>
    </>
  );
}

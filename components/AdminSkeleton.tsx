import AdminNav from "./AdminNav";

/** Shown at once while an admin page loads: the menu stays, the page body shimmers. */
export default function AdminSkeleton() {
  return (
    <>
      <header className="adm-top">
        <a className="adm-brand" href="/admin"><span><b>Midhula Farm Hut</b><small>Admin panel</small></span></a>
        <AdminNav owner />
      </header>
      <main className="adm-main" aria-busy="true" aria-label="Loading">
        <div className="adm-sk" style={{ width: 240, height: 30 }} />
        <div className="adm-sk" style={{ height: 70, marginTop: 16 }} />
        <div className="adm-sk" style={{ height: 150, marginTop: 14 }} />
        <div className="adm-sk" style={{ height: 150, marginTop: 14 }} />
      </main>
    </>
  );
}

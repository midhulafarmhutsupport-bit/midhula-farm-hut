import AdminChrome from "./admin/AdminChrome";

/** Shown at once while an admin page loads: the sidebar stays, the page body shimmers. */
export default function AdminSkeleton() {
  return (
    <AdminChrome owner email="Admin" role="" signOut={null}>
      <div aria-busy="true" aria-label="Loading">
        <div className="adm-sk" style={{ width: 240, height: 30 }} />
        <div className="adm-sk" style={{ height: 70, marginTop: 16 }} />
        <div className="adm-sk" style={{ height: 150, marginTop: 14 }} />
        <div className="adm-sk" style={{ height: 150, marginTop: 14 }} />
      </div>
    </AdminChrome>
  );
}

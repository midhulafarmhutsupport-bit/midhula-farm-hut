import { requireAdmin } from "@/lib/admin/auth";
import { serviceClient } from "@/lib/supabase/service";
import AdminShell from "@/components/AdminShell";
import { addTeamUser, removeTeamUser, resetTeamPassword, setTeamRole } from "../actions";

export default async function Team(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin({ owner: true });
  const svc = serviceClient();
  const members: { id: string; email: string; role: string; created: string }[] = [];
  if (svc) {
    const [{ data: a }, { data: u }] = await Promise.all([svc.from("admin_users").select("user_id,role,created_at").order("created_at"), svc.auth.admin.listUsers({ perPage: 200 })]);
    const emails = new Map((u?.users ?? []).map((x) => [x.id, x.email ?? ""]));
    for (const r of a ?? []) members.push({ id: r.user_id, email: emails.get(r.user_id) ?? "(unknown)", role: r.role, created: r.created_at });
  }
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Team</h1>
      {!svc && <div className="adm-msg err">The server key is missing on Vercel (SUPABASE_SERVICE_ROLE_KEY), so the team cannot be managed yet.</div>}
      <p className="adm-muted"><b>Owner</b>: everything, including settings and team. <b>Staff</b>: products and leads only.</p>
      <div className="adm-scroll">
        <table className="adm-tbl">
          <thead><tr><th>Person</th><th>Role</th><th>Set new password</th><th></th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td><b>{m.email}</b>{m.id === me.id && <> <span className="adm-pill">you</span></>}</td>
                <td>
                  <form action={setTeamRole} className="adm-row" style={{ marginTop: 0 }}>
                    <input type="hidden" name="id" value={m.id} />
                    <select name="role" defaultValue={m.role} aria-label={`Role for ${m.email}`}><option value="staff">Staff</option><option value="owner">Owner</option></select>
                    <button className="sec" type="submit">Save</button>
                  </form>
                </td>
                <td>
                  <form action={resetTeamPassword} className="adm-row" style={{ marginTop: 0 }} autoComplete="off">
                    <input type="hidden" name="id" value={m.id} />
                    <input name="password" type="text" placeholder="New password (12+ characters)" minLength={12} maxLength={72} required autoComplete="off" aria-label={`New password for ${m.email}`} />
                    <button className="sec" type="submit">Set</button>
                  </form>
                </td>
                <td>{m.id !== me.id && <form action={removeTeamUser}><input type="hidden" name="id" value={m.id} /><button className="danger" type="submit">Remove</button></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Add a person</h2>
      <form action={addTeamUser} className="adm-card" autoComplete="off">
        <label htmlFor="te">Email</label><input id="te" name="email" type="email" required maxLength={120} autoComplete="off" style={{ width: "100%" }} />
        <label htmlFor="tp">Password (12+ characters, you choose it and tell them)</label><input id="tp" name="password" type="text" required minLength={12} maxLength={72} autoComplete="off" style={{ width: "100%" }} />
        <label htmlFor="tr">Role</label><select id="tr" name="role" defaultValue="staff"><option value="staff">Staff (products and leads)</option><option value="owner">Owner (everything)</option></select>
        <p className="adm-muted">Tell them the password in person or on a call, not in a public chat. They can change it from Account, and use Forgot password later.</p>
        <p><button type="submit">Add person</button></p>
      </form>
    </AdminShell>
  );
}

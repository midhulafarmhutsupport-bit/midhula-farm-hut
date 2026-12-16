import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import { saveSettings } from "../actions";

export default async function Settings(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin({ owner: true });
  const { data: s } = await userClient().from("settings").select("*").eq("id", 1).maybeSingle();
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Settings</h1>
      {!s ? <p>Settings row missing. Run supabase/admin.sql again.</p> : (
        <form action={saveSettings} className="adm-card">
          <label htmlFor="w">WhatsApp number (digits with country code, no + or spaces)</label>
          <input id="w" name="whatsapp" defaultValue={s.whatsapp} required inputMode="numeric" />
          <label htmlFor="m">Order message ({"{product}"} = fish name, {"{price}"} = price in brackets)</label>
          <textarea id="m" name="message_template" defaultValue={s.message_template} required maxLength={500} />
          <label htmlFor="b">Order button text</label>
          <input id="b" name="order_button_text" defaultValue={s.order_button_text} required maxLength={30} />
          <label htmlFor="a">Announcement bar (leave empty for none)</label>
          <input id="a" name="announcement" defaultValue={s.announcement ?? ""} maxLength={200} style={{ width: "100%" }} />
          <p>
            <label className="inl"><input type="checkbox" name="show_prices" defaultChecked={s.show_prices} />Show prices</label>
            <label className="inl"><input type="checkbox" name="enquiry_only" defaultChecked={s.enquiry_only} />Enquiry only (hides all prices)</label>
            <label className="inl"><input type="checkbox" name="floating_whatsapp" defaultChecked={s.floating_whatsapp} />Floating WhatsApp button</label>
          </p>
          <button type="submit">Save settings</button>
        </form>
      )}
    </AdminShell>
  );
}

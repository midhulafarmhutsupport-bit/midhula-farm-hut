import { requireAdmin } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import AdminShell from "@/components/AdminShell";
import AppearanceForm from "@/components/admin/AppearanceForm";
import { saveSettings, saveSections, saveSocial } from "../actions";
import { cleanSocial, SOCIAL_KEYS, SOCIAL_LABEL, SOCIAL_NOUN } from "@/lib/socialCfg";

export default async function Settings(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin({ owner: true });
  const { data: s } = await userClient().from("settings").select("*").eq("id", 1).maybeSingle();
  const soc = cleanSocial((s as { social?: unknown } | null)?.social, (s as { youtube_url?: string | null } | null)?.youtube_url);
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Settings</h1>
      <p className="adm-muted" style={{ margin: "0 0 18px" }}>Everything that controls how the shop talks to customers, in one place.</p>
      {!s ? <p>Settings row missing. Run supabase/admin.sql again.</p> : (
        <form action={saveSettings} className="adm-card">
          <div className="adm-set">
            <div><h2>WhatsApp and orders</h2><p>The number and the message customers send when they tap Order.</p></div>
            <div>
              <label htmlFor="w">WhatsApp number (digits with country code, no + or spaces)</label>
              <input id="w" name="whatsapp" defaultValue={s.whatsapp} required inputMode="numeric" />
              <label htmlFor="m">Order message ({"{product}"} = fish name, {"{price}"} = price in brackets)</label>
              <textarea id="m" name="message_template" defaultValue={s.message_template} required maxLength={500} />
              <label htmlFor="b">Order button text</label>
              <input id="b" name="order_button_text" defaultValue={s.order_button_text} required maxLength={30} />
              <p style={{ margin: "12px 0 0" }}>
                <label className="inl"><input type="checkbox" name="floating_whatsapp" defaultChecked={s.floating_whatsapp} />Floating WhatsApp button</label>
              </p>
              <div className="adm-set-save"><button type="submit">Save settings</button></div>
            </div>
          </div>
          <div className="adm-set">
            <div><h2>Prices</h2><p>Choose whether visitors see prices.</p></div>
            <div>
              <p style={{ margin: 0 }}>
                <label className="inl"><input type="checkbox" name="show_prices" defaultChecked={s.show_prices} />Show prices</label>
                <label className="inl"><input type="checkbox" name="enquiry_only" defaultChecked={s.enquiry_only} />Enquiry only (hides all prices)</label>
              </p>
              <div className="adm-set-save"><button type="submit">Save settings</button></div>
            </div>
          </div>
          <div className="adm-set">
            <div><h2>Announcement bar</h2><p>The line shown first in the moving bar at the top of the website.</p></div>
            <div>
              <label htmlFor="a">Announcement (leave empty for none)</label>
              <input id="a" name="announcement" defaultValue={s.announcement ?? ""} maxLength={200} style={{ width: "100%" }} />
              <p className="adm-muted" style={{ marginTop: 8 }}>Colours, speed and font of the bar are in Offers, under Moving bar style.</p>
              <div className="adm-set-save"><button type="submit">Save settings</button></div>
            </div>
          </div>
        </form>
      )}
      {s && (
        <>
        <form action={saveSocial} className="adm-card" style={{ marginTop: 18 }}>
          <div className="adm-set">
            <div><h2>Social media</h2><p>Used by the follower cards on the home page and the small icons in the footer. A platform with an empty link is hidden everywhere. Type the numbers yourself and update them when they change; the website never works them out.</p></div>
            <div style={{ display: "grid", gap: 14 }}>
              {SOCIAL_KEYS.map((k) => (
                <fieldset key={k} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 12, margin: 0, display: "grid", gap: 8 }}>
                  <legend><b>{SOCIAL_LABEL[k]}</b></legend>
                  <label htmlFor={`s-${k}-u`}>Link</label>
                  <input id={`s-${k}-u`} name={`${k}_url`} defaultValue={soc[k].url} maxLength={300} inputMode="url" placeholder={`https://… (empty = hide ${SOCIAL_LABEL[k]})`} style={{ width: "100%" }} />
                  <label htmlFor={`s-${k}-c`}>Number of {SOCIAL_NOUN[k]} (optional, e.g. 28.7K+)</label>
                  <input id={`s-${k}-c`} name={`${k}_count`} defaultValue={soc[k].count} maxLength={12} placeholder="28.7K+" style={{ width: "100%", maxWidth: 220 }} />
                </fieldset>
              ))}
              <fieldset style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 12, margin: 0, display: "grid", gap: 8 }}>
                <legend><b>WhatsApp group</b></legend>
                <label><input type="checkbox" name="group_on" defaultChecked={soc.group.on} /> Show &ldquo;Join our WhatsApp group&rdquo; on the website (in the &ldquo;Watch the Farm&rdquo; cards and as an icon in the footer)</label>
                <label htmlFor="s-gu">Group invite link</label>
                <input id="s-gu" name="group_url" defaultValue={soc.group.url} maxLength={200} inputMode="url" placeholder="https://chat.whatsapp.com/…" style={{ width: "100%" }} />
              </fieldset>
              <fieldset style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 12, margin: 0, display: "grid", gap: 8 }}>
                <legend><b>Developer credit (bottom of the footer)</b></legend>
                <label><input type="checkbox" name="credit_on" defaultChecked={soc.credit.on} /> Show the credit line</label>
                <label htmlFor="s-cl">Small text before the name</label>
                <input id="s-cl" name="credit_lead" defaultValue={soc.credit.lead} maxLength={60} style={{ width: "100%" }} />
                <label htmlFor="s-cn">Company name</label>
                <input id="s-cn" name="credit_name" defaultValue={soc.credit.name} maxLength={60} style={{ width: "100%" }} />
                <label htmlFor="s-cu">Company website (optional, opens in a new tab)</label>
                <input id="s-cu" name="credit_url" defaultValue={soc.credit.url} maxLength={300} inputMode="url" placeholder="https://…" style={{ width: "100%" }} />
              </fieldset>
              <div className="adm-set-save"><button type="submit">Save social media</button></div>
            </div>
          </div>
        </form>
        <form action={saveSections} className="adm-card">
          <div className="adm-set">
            <div><h2>Website sections</h2><p>Switch a whole section on or off. Switching off only hides it; nothing is deleted.</p></div>
            <div>
              <p style={{ margin: 0 }}>
                <label className="inl"><input type="checkbox" name="show_reels" defaultChecked={s.show_reels} />Latest reels</label>
                <label className="inl"><input type="checkbox" name="show_reviews" defaultChecked={s.show_reviews} />Customer reviews</label>
                <label className="inl"><input type="checkbox" name="show_follow" defaultChecked={s.show_follow} />Instagram and YouTube box</label>
                <label className="inl"><input type="checkbox" name="show_how" defaultChecked={s.show_how} />How to order</label>
                <label className="inl"><input type="checkbox" name="show_ticker" defaultChecked={s.show_ticker} />Moving news bar</label>
                <label className="inl"><input type="checkbox" name="show_offers" defaultChecked={s.show_offers} />Offers section</label>
                <label className="inl"><input type="checkbox" name="show_blog" defaultChecked={s.show_blog} />Blog section</label>
              </p>
              <div className="adm-set-save"><button type="submit">Save sections</button></div>
            </div>
          </div>
        </form>
        </>
      )}
      <AppearanceForm />
      <section className="adm-card">
        <div className="adm-set">
          <div><h2>Security and account</h2><p>Your own sign-in details and who else can open the admin.</p></div>
          <div className="adm-row" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a className="btn sec" href="/admin/account">Password and sign-in</a>
            <a className="btn sec" href="/admin/team">Team and permissions</a>
            <a className="btn sec" href="/admin/theme">Website look (public theme)</a>
          </div>
        </div>
      </section>
    </AdminShell>
  );
}

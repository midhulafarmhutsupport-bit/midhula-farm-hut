import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import { blockTexts } from "@/lib/blocks.server";
import { saveBlock, resetBlock, saveHeadings } from "../actions";
import { HEADING_DEFS, cleanHeadings } from "@/lib/headings";
import { userClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const SECTIONS = [
  { key: "why", title: "Why Midhula Farm Hut (cards)", how: "One card per line: icon | title | text. The icon is one of: farm, video, fish, chat, social, shield, truck, leaf, heart, star, pin, clock (or one emoji)." },
  { key: "good", title: "Good to know before you order (boxes)", how: "A line starting with ## makes a box title. Lines starting with - are the points in that box." },
  { key: "faq", title: "Questions people ask (FAQ)", how: "Write Q: then the question, and on the next line A: then the answer. Leave a blank line between questions." },
] as const;

export default async function Blocks(props: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireAdmin();
  const t = await blockTexts();
  const { data: hs } = await userClient().from("settings").select("headings").eq("id", 1).maybeSingle();
  const hd = cleanHeadings((hs as { headings?: unknown } | null)?.headings);
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Home page text</h1>
      <p style={{ color: "var(--muted)" }}>Change the three text sections that appear near the bottom of the home page. Only write what is true for your farm (delivery, payment, replacement). To add a link write <code>[words](/p/about-us)</code> or <code>[words](https://…)</code>. Nothing here is ever treated as code.</p>
      <details className="adm-card" open>
        <summary><b>Section headings</b> <small>(rename the titles on the home page)</small></summary>
        <p style={{ color: "var(--muted)" }}>Change the title, and where shown the line under it, of each section. Leave a box empty to keep the original wording. New Arrivals and Customer Favourites are renamed in New &amp; Favourites; the first big heading is in Hero.</p>
        <form action={saveHeadings} style={{ display: "grid", gap: 10 }}>
          {HEADING_DEFS.map((d) => (
            <fieldset key={d.key} style={{ border: "1px solid var(--line, #d8e3ea)", borderRadius: 10, padding: 10, display: "grid", gap: 6 }}>
              <legend>{d.label}</legend>
              <label>Title <input name={"t_" + d.key} defaultValue={hd[d.key]?.title ?? ""} placeholder={d.title} maxLength={80} style={{ width: "100%" }} /></label>
              {d.sub !== undefined && <label>Line under it <input name={"s_" + d.key} defaultValue={hd[d.key]?.sub ?? ""} placeholder={d.sub} maxLength={200} style={{ width: "100%" }} /></label>}
              {d.subNote && <small className="adm-muted">{d.subNote}</small>}
              <span style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                <label className="inl"><input type="checkbox" name={"h_" + d.key} defaultChecked={hd[d.key]?.hideTitle === true} /> Hide this heading (the content stays)</label>
                {d.key !== "shop" && <label className="inl"><input type="checkbox" name={"o_" + d.key} defaultChecked={hd[d.key]?.off === true} /> Hide this whole section</label>}
              </span>
            </fieldset>
          ))}
          <div><button type="submit">Save headings</button></div>
        </form>
      </details>
      {SECTIONS.map((s) => (
        <details key={s.key} className="adm-card" open={s.key === "faq"}>
          <summary><b>{s.title}</b> {t.edited[s.key] ? <span className="adm-pill">Edited</span> : <small>(original text)</small>}</summary>
          <p style={{ color: "var(--muted)" }}>{s.how}</p>
          <form action={saveBlock} style={{ display: "grid", gap: 10 }}>
            <input type="hidden" name="key" value={s.key} />
            <textarea name="body" defaultValue={t[s.key]} rows={s.key === "why" ? 10 : 18} maxLength={8000} required style={{ fontFamily: "inherit", width: "100%" }} aria-label={s.title} />
            <div><button type="submit">Save</button></div>
          </form>
          {t.edited[s.key] && <form action={resetBlock} style={{ marginTop: 8 }}><input type="hidden" name="key" value={s.key} /><button type="submit" className="sec">Go back to the original text</button></form>}
        </details>
      ))}
    </AdminShell>
  );
}

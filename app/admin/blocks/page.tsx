import { requireAdmin } from "@/lib/admin/auth";
import AdminShell from "@/components/AdminShell";
import { blockTexts } from "@/lib/blocks.server";
import { saveBlock, resetBlock } from "../actions";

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
  return (
    <AdminShell me={me} msg={{ ok: searchParams.ok, err: searchParams.err }}>
      <h1>Home page text</h1>
      <p style={{ color: "var(--muted)" }}>Change the three text sections that appear near the bottom of the home page. Only write what is true for your farm (delivery, payment, replacement). To add a link write <code>[words](/p/about-us)</code> or <code>[words](https://…)</code>. Nothing here is ever treated as code.</p>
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

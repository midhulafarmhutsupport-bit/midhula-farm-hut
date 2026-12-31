"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { applyPrefs, readPrefs, savePrefs, type AdmMode } from "@/lib/admPrefs";

type Item = [href: string, label: string, icon: string, ownerOnly?: boolean];
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Management", items: [["/admin", "Dashboard", "dash"], ["/admin/products", "Products", "box"], ["/admin/leads", "Enquiries", "leads"], ["/admin/reviews", "Reviews", "star"]] },
  { title: "Marketing", items: [["/admin/offers", "Offers", "tag"], ["/admin/reels", "Reels", "film"], ["/admin/updates", "Updates", "bell"], ["/admin/blog", "Blog", "pen"], ["/admin/insights", "Insights", "chart"]] },
  { title: "Website content", items: [["/admin/pages", "Pages", "layout"], ["/admin/blocks", "Home text", "type"], ["/admin/collections", "New & Favourites", "star"], ["/admin/hero", "Hero banner", "image"]] },
  { title: "Design", items: [["/admin/editor", "Theme editor", "sliders"], ["/admin/theme", "Colours & aquarium", "palette"]] },
  { title: "Administration", items: [["/admin/team", "Team", "team", true], ["/admin/activity", "Activity", "doc", true], ["/admin/settings", "Settings", "cog", true], ["/admin/account", "Account", "user"]] },
];
const MODES: [AdmMode, string, string][] = [["light", "Light", "sun"], ["dark", "Dark", "moon"], ["system", "System", "auto"]];

/** Sidebar, top bar (breadcrumb, theme switch, account) and the unsaved-submit guard for every admin page. */
export default function AdminChrome({ owner, email, role, signOut, children }: { owner: boolean; email: string; role: string; signOut: React.ReactNode; children: React.ReactNode }) {
  const path = usePathname() || "/admin";
  const [open, setOpen] = useState(false), [collapsed, setCollapsed] = useState(false), [mode, setMode] = useState<AdmMode>("system"), [menu, setMenu] = useState(false);
  useEffect(() => {
    const p = readPrefs(); setMode(p.mode); applyPrefs(p);
    try { setCollapsed(localStorage.getItem("mfh-adm-collapsed") === "1"); } catch {}
    const on = (e: Event) => setMode((e as CustomEvent).detail.mode);
    const mq = matchMedia("(prefers-color-scheme: dark)"), sys = () => { const c = readPrefs(); if (c.mode === "system") applyPrefs(c); };
    window.addEventListener("adm-prefs", on); mq.addEventListener("change", sys);
    return () => { window.removeEventListener("adm-prefs", on); mq.removeEventListener("change", sys); };
  }, []);
  useEffect(() => { setOpen(false); setMenu(false); }, [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setMenu(false); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const active = (h: string) => (h === "/admin" ? path === h : path === h || path.startsWith(h + "/"));
  const all = GROUPS.flatMap((g) => g.items), cur = all.filter((i) => active(i[0])).sort((a, b) => b[0].length - a[0].length)[0];
  const sub = cur && path !== cur[0] ? (path.endsWith("/new") ? "New" : "Edit") : null;
  const setTheme = (m: AdmMode) => { setMode(m); savePrefs({ ...readPrefs(), mode: m }); };
  const toggle = () => setCollapsed((c) => { try { localStorage.setItem("mfh-adm-collapsed", c ? "0" : "1"); } catch {} return !c; });
  return (
    <div className={"adm-app" + (collapsed ? " is-collapsed" : "") + (open ? " is-open" : "")}>
      <aside className="adm-side" aria-label="Admin sections">
        <div className="adm-side-head">
          <Link href="/admin" className="adm-brand" prefetch>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" width={34} height={34} />
            <span><b>Midhula Farm Hut</b><small>Admin panel</small></span>
          </Link>
          <button type="button" className="adm-iconbtn adm-only-m" onClick={() => setOpen(false)} aria-label="Close menu"><Icon n="close" /></button>
        </div>
        <nav className="adm-snav">
          {GROUPS.map((g) => {
            const items = g.items.filter((i) => !i[3] || owner);
            return items.length ? (
              <div key={g.title} className="adm-grp">
                <p className="adm-grp-t">{g.title}</p>
                {items.map(([href, label, icon]) => <Link key={href} href={href} prefetch title={label} aria-current={active(href) && cur?.[0] === href ? "page" : undefined}><Icon n={icon} /><span>{label}</span></Link>)}
              </div>
            ) : null;
          })}
        </nav>
        <button type="button" className="adm-collapse adm-only-d" onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={collapsed}><span className="adm-cv"><Icon n="chev" /></span><span>Collapse</span></button>
      </aside>
      {open && <button type="button" className="adm-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="adm-col">
        <header className="adm-bar2">
          <button type="button" className="adm-iconbtn adm-only-m" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Icon n="menu" /></button>
          <nav className="adm-crumbs" aria-label="Breadcrumb"><Link href="/admin">Admin</Link>{cur && cur[0] !== "/admin" && <><i>/</i>{sub ? <Link href={cur[0]}>{cur[1]}</Link> : <b aria-current="page">{cur[1]}</b>}</>}{sub && <><i>/</i><b aria-current="page">{sub}</b></>}{cur?.[0] === "/admin" && <><i>/</i><b aria-current="page">Dashboard</b></>}</nav>
          <div className="adm-tools">
            <a className="adm-site" href="/" target="_blank" rel="noreferrer"><span>View site</span><Icon n="ext" s={15} /></a>
            <div className="adm-seg" role="radiogroup" aria-label="Colour theme">
              {MODES.map(([m, label, icon]) => <button key={m} type="button" role="radio" aria-checked={mode === m} title={label + " theme"} className={mode === m ? "on" : ""} onClick={() => setTheme(m)}><Icon n={icon} s={16} /><span className="sr">{label}</span></button>)}
            </div>
            <div className="adm-acct">
              <button type="button" className="adm-who2" aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu((v) => !v)}><span className="adm-av" aria-hidden="true">{email.slice(0, 1).toUpperCase()}</span><span className="adm-who-t"><b>{email}</b><small>{role}</small></span></button>
              {menu && <div className="adm-pop" role="menu"><p>{email}<small>{role}</small></p><Link href="/admin/account" role="menuitem"><Icon n="user" s={16} />Account</Link>{owner && <Link href="/admin/settings" role="menuitem"><Icon n="cog" s={16} />Settings</Link>}<div className="adm-pop-out">{signOut}</div></div>}
            </div>
          </div>
        </header>
        <main className="adm-main">{children}</main>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { publicUpdates } from "@/lib/updates";
import { siteTheme } from "@/lib/pages";
import SiteTheme from "@/components/SiteTheme";
import { UpdateCard } from "@/components/Updates";

export const revalidate = 60;
export const metadata: Metadata = { title: "Updates | Midhula Farm Hut", description: "New arrivals, farm news, videos and notices from Midhula Farm Hut.", alternates: { canonical: "/updates" } };
export default async function UpdatesPage() {
  const [all, theme] = await Promise.all([publicUpdates(60), siteTheme()]);
  const items = all.filter((u) => u.placements.includes("updates"));
  return (
    <div className="page-doc">
      <SiteTheme theme={theme} />
      <header className="pd-head wrap"><a className="pd-back" href="/">&larr; Midhula Farm Hut</a></header>
      <main className="wrap pd-main">
        <h1>Updates</h1>
        <p className="blog-lead">New arrivals, farm news, videos and notices.</p>
        {items.length === 0 ? <p className="blog-empty">No updates right now. Please check back soon.</p> : <div className="upd-grid">{items.map((u) => <UpdateCard key={u.id} u={u} />)}</div>}
      </main>
    </div>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminNav({ owner }: { owner: boolean }) {
  const path = usePathname();
  const items = [["/admin", "Dashboard"], ["/admin/products", "Products"], ["/admin/leads", "Leads"], ["/admin/reviews", "Reviews"], ["/admin/insights", "Insights"], ["/admin/offers", "Offers"], ["/admin/reels", "Reels"], ["/admin/blog", "Blog"], ["/admin/pages", "Pages"], ["/admin/blocks", "Home text"], ["/admin/theme", "Theme"], ...(owner ? [["/admin/team", "Team"], ["/admin/settings", "Settings"]] : []), ["/admin/account", "Account"]];
  return (
    <nav aria-label="Admin" className="adm-nav">
      {items.map(([href, label]) => <Link key={href} href={href} prefetch aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>{label}</Link>)}
    </nav>
  );
}

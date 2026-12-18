"use client";
import { usePathname } from "next/navigation";

export default function AdminNav({ owner }: { owner: boolean }) {
  const path = usePathname();
  const items = [["/admin", "Dashboard"], ["/admin/products", "Products"], ["/admin/leads", "Leads"], ["/admin/reviews", "Reviews"], ["/admin/insights", "Insights"], ["/admin/offers", "Offers"], ["/admin/reels", "Reels"], ["/admin/pages", "Pages"], ["/admin/blocks", "Home text"], ...(owner ? [["/admin/team", "Team"], ["/admin/settings", "Settings"]] : []), ["/admin/account", "Account"]];
  return (
    <nav aria-label="Admin" className="adm-nav">
      {items.map(([href, label]) => <a key={href} href={href} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>{label}</a>)}
    </nav>
  );
}

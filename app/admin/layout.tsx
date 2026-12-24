import type { Metadata } from "next";
import "./admin.css";
import { ADM_BOOT } from "@/lib/admPrefs";
import { siteTheme } from "@/lib/pages";
import { fontHref, themeVars } from "@/lib/theme";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // The admin uses the same fonts as the website, including any font chosen in Admin → Theme.
  const theme = await siteTheme(), v = themeVars(theme), href = fontHref(theme);
  return (
    <div className="adm" suppressHydrationWarning>
      <style dangerouslySetInnerHTML={{ __html: `.adm{--font-d:${v["--font-d"]};--font-b:${v["--font-b"]}}` }} />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      {href && <link rel="stylesheet" href={href} />}
      <script dangerouslySetInnerHTML={{ __html: ADM_BOOT }} />
      {children}
    </div>
  );
}

import type { Metadata } from "next";
import "./admin.css";
import { ADM_BOOT } from "@/lib/admPrefs";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="adm" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: ADM_BOOT }} />
      {children}
    </div>
  );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Midhula Farm Hut | Ornamental fish in Thrissur, Kerala",
  description: "Guppies, platies, swordtails, cichlids, shrimp, aquarium plants and fish food from Midhula Farm Hut, Nooluvally, Thrissur. Pick your fish and order on WhatsApp.",
  alternates: { canonical: "/" },
  keywords: ["ornamental fish Kerala", "guppy fish Kerala", "aquarium fish Thrissur", "Midhula Farm Hut", "freshwater ornamental fish"],
  openGraph: { title: "Midhula Farm Hut", description: "Ornamental fish farm in Thrissur, Kerala. Order on WhatsApp.", type: "website", url: SITE, images: ["/logo.png"] },
  twitter: { card: "summary", title: "Midhula Farm Hut", description: "Ornamental fish farm in Thrissur, Kerala.", images: ["/logo.png"] },
  icons: { icon: "/logo.png" },
};
export const viewport: Viewport = { themeColor: "#090c12", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const org = {
    "@context": "https://schema.org", "@type": "Organization", name: "Midhula Farm Hut", url: SITE, logo: SITE + "/logo.png",
    email: "midhulafarmhut@gmail.com", telephone: "+91 81291 20437",
    address: { "@type": "PostalAddress", addressLocality: "Nooluvally, Thrissur", addressRegion: "Kerala", addressCountry: "IN" },
    sameAs: ["https://www.instagram.com/midhula_farm_hut"],
  };
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=DM+Sans:wght@400;500;700&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: 'try{var s=localStorage.getItem("mfh-theme");document.documentElement.setAttribute("data-theme",s==="light"?"light":"dark")}catch(e){}' }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

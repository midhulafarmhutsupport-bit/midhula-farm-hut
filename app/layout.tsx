import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./premium.css";

import { SITE, BRAND_TITLE, BRAND_DESC } from "@/lib/brand";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: BRAND_TITLE, template: "%s" },
  applicationName: "Midhula Farm Hut",
  description: BRAND_DESC,
  keywords: ["Midhula Farm Hut", "Midhula Farm Hut Thrissur", "Midhula Farm Hut Nooluvally", "ornamental fish farm Thrissur", "ornamental fish Kerala", "aquarium fish Thrissur", "guppy fish Kerala", "platy fish Kerala", "freshwater ornamental fish", "aquarium plants Kerala", "shrimp Kerala", "fish farm Chembuchira", "അലങ്കാര മത്സ്യം തൃശ്ശൂർ", "മിഥുല ഫാം ഹട്ട്"],
  authors: [{ name: "Midhula Farm Hut" }], creator: "Midhula Farm Hut", publisher: "Midhula Farm Hut", category: "shopping",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "z8RHShNDfMe5t2E4WAaZFTGu7nTBLrgkwleyGNGUV-U", other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined },
  openGraph: { title: BRAND_TITLE, description: BRAND_DESC, type: "website", siteName: "Midhula Farm Hut", locale: "en_IN", images: ["/logo.png"] },
  twitter: { card: "summary", title: "Midhula Farm Hut", description: "Ornamental fish farm in Thrissur, Kerala.", images: ["/logo.png"] },
  icons: { icon: "/logo.png" },
};
export const viewport: Viewport = { themeColor: "#090c12", viewportFit: "cover", width: "device-width", initialScale: 1 };

import RecoveryHashRedirect from "@/components/RecoveryHashRedirect";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const phone = "+918129120437", email = "midhulafarmhut@gmail.com", insta = "https://www.instagram.com/midhula_farm_hut";
  const addr = { "@type": "PostalAddress", streetAddress: "Nooluvally, Chembuchira post", addressLocality: "Thrissur", addressRegion: "Kerala", addressCountry: "IN" };
  // Only details the owner has confirmed are listed. No map position, opening hours, price range or ratings are claimed.
  const org = { "@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#organization", name: "Midhula Farm Hut", url: SITE, logo: { "@type": "ImageObject", url: SITE + "/logo.png" }, image: SITE + "/logo.png", description: "Midhula Farm Hut is an ornamental fish farm at Nooluvally, Chembuchira, Thrissur, Kerala selling freshwater ornamental fish, shrimp, aquarium plants and fish food.", email, telephone: phone, address: addr, contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", telephone: phone, email, areaServed: "IN" }], sameAs: [insta] };
  const biz = { "@context": "https://schema.org", "@type": ["LocalBusiness", "PetStore"], "@id": SITE + "/#business", name: "Midhula Farm Hut", url: SITE, logo: SITE + "/logo.png", image: SITE + "/logo.png", description: "Ornamental fish farm at Nooluvally, Chembuchira, Thrissur, Kerala. Orders on WhatsApp.", email, telephone: phone, address: addr, sameAs: [insta], parentOrganization: { "@id": SITE + "/#organization" } };
  const site = { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE + "/#website", url: SITE, name: "Midhula Farm Hut", inLanguage: "en-IN", publisher: { "@id": SITE + "/#organization" } };
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: 'try{var s=localStorage.getItem("mfh-theme");document.documentElement.setAttribute("data-theme",s==="dark"?"dark":"light")}catch(e){}' }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(biz) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(site) }} />
      </head>
      <body>{children}<RecoveryHashRedirect /></body>
    </html>
  );
}

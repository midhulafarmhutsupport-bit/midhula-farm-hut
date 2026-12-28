import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./premium.css";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut-cyan.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Midhula Farm Hut | Ornamental fish farm in Thrissur, Kerala", template: "%s" },
  applicationName: "Midhula Farm Hut",
  description: "Midhula Farm Hut, Nooluvally, Chembuchira, Thrissur, Kerala. Ornamental fish farm selling guppies, platies, swordtails, cichlids, shrimp, aquarium plants and fish food. Pick your fish and order on WhatsApp.",
  keywords: ["Midhula Farm Hut", "Midhula Farm Hut Thrissur", "Midhula Farm Hut Nooluvally", "ornamental fish farm Thrissur", "ornamental fish Kerala", "aquarium fish Thrissur", "guppy fish Kerala", "platy fish Kerala", "freshwater ornamental fish", "aquarium plants Kerala", "shrimp Kerala", "fish farm Chembuchira", "അലങ്കാര മത്സ്യം തൃശ്ശൂർ", "മിഥുല ഫാം ഹട്ട്"],
  authors: [{ name: "Midhula Farm Hut" }], creator: "Midhula Farm Hut", publisher: "Midhula Farm Hut", category: "shopping",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "z8RHShNDfMe5t2E4WAaZFTGu7nTBLrgkwleyGNGUV-U", other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined },
  openGraph: { title: "Midhula Farm Hut | Ornamental fish farm in Thrissur, Kerala", description: "Ornamental fish, shrimp and aquarium plants from Nooluvally, Thrissur. Order on WhatsApp.", type: "website", url: SITE, siteName: "Midhula Farm Hut", locale: "en_IN", images: ["/logo.png"] },
  twitter: { card: "summary", title: "Midhula Farm Hut", description: "Ornamental fish farm in Thrissur, Kerala.", images: ["/logo.png"] },
  icons: { icon: "/logo.png" },
};
export const viewport: Viewport = { themeColor: "#090c12", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const org = {
    "@context": "https://schema.org", "@type": ["LocalBusiness", "PetStore"], "@id": SITE + "/#business", name: "Midhula Farm Hut", alternateName: ["Midhula Farm Hut Thrissur", "Midhula Farm Hut Nooluvally", "Midhula Fish Farm"], url: SITE, logo: SITE + "/logo.png", image: SITE + "/logo.png",
    description: "Ornamental fish farm at Nooluvally, Chembuchira, Thrissur, Kerala selling freshwater ornamental fish, shrimp, aquarium plants and fish food. Orders on WhatsApp.",
    email: "midhulafarmhut@gmail.com", telephone: "+91 81291 20437",
    address: { "@type": "PostalAddress", addressLocality: "Nooluvally, Chembuchira, Thrissur", addressRegion: "Kerala", addressCountry: "IN" },
    sameAs: ["https://www.instagram.com/midhula_farm_hut"],
  };
  const site = { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE + "/#website", url: SITE, name: "Midhula Farm Hut", alternateName: ["Midhula Farm Hut Thrissur", "midhulafarmhut"], inLanguage: "en-IN", publisher: { "@id": SITE + "/#business" } };
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: 'try{var s=localStorage.getItem("mfh-theme");document.documentElement.setAttribute("data-theme",s==="dark"?"dark":"light")}catch(e){}' }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(site) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

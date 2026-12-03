import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://midhula-farm-hut.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Midhula Farm Hut | Ornamental Fish in Thrissur",
  description:
    "Ornamental fish, aquarium plants and fish food from Midhula Farm Hut in Thrissur, Kerala.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Midhula Farm Hut",
    description: "Ornamental fish, plants and aquarium supplies in Thrissur, Kerala.",
    type: "website",
    url: SITE_URL,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

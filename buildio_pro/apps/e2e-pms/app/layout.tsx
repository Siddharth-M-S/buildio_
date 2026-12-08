import type { Metadata } from "next";
import { Geist_Mono, Outfit } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

const title = "E2E PMS";
const description =
  "Explore a sourcing workspace for requests for quotes, supplier comparisons, contracts, and procurement tasks.";

export const metadata: Metadata = {
  metadataBase: new URL("https://buildio-e2e-pms.netlify.app"),
  applicationName: "E2E PMS",
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "E2E PMS",
    type: "website",
    locale: "en_US",
    images: [
      { url: "/social-preview.png", width: 1200, height: 630, alt: "E2E PMS" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/social-preview.png"],
  },
  appleWebApp: {
    title,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

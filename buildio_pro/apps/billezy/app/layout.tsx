import { Button } from "@workspace/ui/components/button";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { Toaster } from "@workspace/ui/components/sonner";
import { ExternalLink, House } from "lucide-react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";

import "./globals.css";

import { Providers } from "@/components/providers";
import { ThemeToggle } from "@/components/theme-toggle";

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const title = "Billezy";
const description =
  "Split bills for shared group expenses. Track balances, see who owes whom, and settle up with friends.";

export const metadata: Metadata = {
  metadataBase: new URL("https://billezy.buildio.pro"),
  applicationName: "Billezy",
  title,
  description,
  manifest: "/manifest.json",
  openGraph: {
    title,
    description,
    siteName: "Billezy",
    type: "website",
    locale: "en_US",
    images: [
      { url: "/social-preview.png", width: 1200, height: 630, alt: "Billezy" },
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
    capable: true,
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fontSans.variable} ${fontMono.variable} font-sans antialiased `}
      >
        <Providers>
          <header className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-3 pt-3 sm:px-4">
            <nav
              aria-label="Main navigation"
              className="flex items-center gap-2"
            >
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={
                  <Link href="/" aria-label="Billezy home">
                    <House aria-hidden="true" /> Billezy
                  </Link>
                }
              />
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <a href="/" target="_blank" rel="noopener noreferrer">
                    New split <ExternalLink aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                }
              />
            </nav>
            <ThemeToggle />
          </header>
          {children}
          <MoreAppsFooter current="billezy" />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}

import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { Comic_Neue } from "next/font/google";

import BloomContainer from "@/components/bloom-container";
import { Providers } from "@/components/providers";

import { Footer } from "./_components/footer/Footer";
import { Navbar } from "./_components/nav/Navbar";

import "./globals.css";

const comicNeue = Comic_Neue({ weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Varun Teja K | Full Stack Engineer",
  description:
    "Full Stack Engineer with 5+ years of experience in Next.js, React, Node.js, and AI-driven systems.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactNode {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-title" content="varunteja" />
      </head>
      <body className={`${comicNeue.className} scroll-smooth antialiased`}>
        <Providers>
          <BloomContainer>
            <div className="flex min-h-screen w-full flex-col">
              <Navbar />
              <div className="flex-1 p-4">{children}</div>
              <Footer />
              <MoreAppsFooter current="portfolio" />
            </div>
          </BloomContainer>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}

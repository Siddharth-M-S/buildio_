import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { Comic_Neue } from "next/font/google";

import BloomContainer from "@/components/bloom-container";
import { Providers } from "@/components/providers";

import { Footer } from "./_components/footer/Footer";
import { Navbar } from "./_components/nav/Navbar";

import "./globals.css";

const comicNeue = Comic_Neue({ weight: "400", subsets: ["latin"] });

const title = "Varun Teja K | Full Stack Engineer";
const description =
  "Full Stack Engineer building web applications with Next.js, React, Node.js, and AI-integrated systems. Explore my experience and projects.";

export const metadata: Metadata = {
  metadataBase: new URL("https://varunteja007006.netlify.app"),
  applicationName: "Varun Teja K",
  title,
  description,
  manifest: "/manifest.webmanifest",
  openGraph: {
    title,
    description,
    siteName: "Varun Teja K",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Varun Teja K",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/social-preview.png"],
  },
  appleWebApp: {
    title: "Varun Teja K",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactNode {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${comicNeue.className} scroll-smooth antialiased`}>
        <Providers>
          <BloomContainer>
            <div className="flex min-h-screen w-full flex-col">
              <Navbar />
              <div className="flex-1 p-4">{children}</div>
              <Footer />
            </div>
          </BloomContainer>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}

import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import { SiteShell } from "@/components/site-shell";

import "./globals.css";

const title = "Scribble";
const description =
  "Draw, guess, and play together in realtime. Create a private room, invite friends, and take turns drawing mystery words.";

export const metadata: Metadata = {
  metadataBase: new URL("https://scribble.buildio.pro"),
  applicationName: "Scribble",
  title,
  description,
  manifest: "/manifest.json",
  openGraph: {
    title,
    description,
    siteName: "Scribble",
    type: "website",
    locale: "en_US",
    images: [
      { url: "/social-preview.png", width: 1200, height: 630, alt: "Scribble" },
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>
          <SiteShell>{children}</SiteShell>
          <Toaster position="top-center" />
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata } from "next";

import "@workspace/ui/globals.css";

import { Providers } from "@/components/providers";

const title = "Buildio.pro";
const description =
  "Discover Buildio apps for planning poker, splitting bills, drawing games, gift exchanges, and everyday tools.";

export const metadata: Metadata = {
  metadataBase: new URL("https://buildio.pro"),
  applicationName: "Buildio.pro",
  title,
  description,
  manifest: "/manifest.json",
  openGraph: {
    title,
    description,
    siteName: "Buildio.pro",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Buildio.pro",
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
      <body className={`font-sans antialiased `}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

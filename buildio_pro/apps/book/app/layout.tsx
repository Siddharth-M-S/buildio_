import type { Metadata, Viewport } from "next";

import "./globals.css";

import { Providers } from "@/components/providers";

const title = "Book";
const description =
  "Organize your reading, capture notes, and keep your ideas together in a personal book workspace.";

export const metadata: Metadata = {
  applicationName: "Book",
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "Book",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
  appleWebApp: {
    title,
  },
};

export const viewport: Viewport = {
  themeColor: "oklch(0.2683 0.0279 150.7681)",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

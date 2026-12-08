import { PageTransition } from "@workspace/ui/components/animate-ui/components/page-transition";
import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";

import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Providers } from "@/components/providers";

import "./globals.css";

const title = "Poker Planner";
const description =
  "Estimate stories together with realtime planning poker. Create a room, invite your team, and reveal votes when everyone is ready.";

export const metadata: Metadata = {
  metadataBase: new URL("https://poker-planner.buildio.pro"),
  applicationName: "Poker Planner",
  title,
  description,
  manifest: "/manifest.json",
  openGraph: {
    title,
    description,
    siteName: "Poker Planner",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Poker Planner",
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
      <body className={`font-sans antialiased`}>
        <Providers>
          <main className="min-h-screen bg-secondary">
            <div className="p-2 md:p-4">
              <section className="sm:min-h-[calc(100svh-5rem)] min-h-[calc(100svh-3rem)] rounded-lg border border-border bg-background p-2 md:py-6 md:px-4">
                <Navbar />
                <PageTransition effect="stack">{children}</PageTransition>
              </section>
            </div>
          </main>
          <div className="pt-0 pb-4 px-2 md:pb-8 md:pt-0 md:px-4 bg-secondary">
            <div className="bg-background py-5 rounded-lg border border-border">
              <Footer />
            </div>
          </div>
          <Toaster position="top-center" />
        </Providers>
      </body>
    </html>
  );
}

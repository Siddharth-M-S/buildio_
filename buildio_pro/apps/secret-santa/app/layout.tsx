import { PageTransition } from "@workspace/ui/components/animate-ui/components/page-transition";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { SnowfallBackground } from "@workspace/ui/components/snowfall";
import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { Suspense } from "react";

import { LegalLinks } from "@/components/legal-links";
import { Navbar } from "@/components/navbar";
import { Providers } from "@/components/providers";
import { ConvexAuthNextjsServerProvider } from "@/lib/convex-auth";
import { snowfallOptions } from "@/lib/snowfall";

import "./globals.css";

const nunito = Nunito({
  variable: "--font-cozy",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
});

const title = "Secret Santa";
const description =
  "Organize gift exchanges with friends, family, and teams using shared wishlists, random draws, and private Santa chat.";

export const metadata: Metadata = {
  metadataBase: new URL("https://secret-santa.buildio.pro"),
  applicationName: "Secret Santa",
  title,
  description,
  manifest: "/manifest.json",
  openGraph: {
    title,
    description,
    siteName: "Secret Santa",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Secret Santa",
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
      <body className={`${nunito.variable} font-sans antialiased`}>
        <Suspense>
          <ConvexAuthNextjsServerProvider>
            <Providers>
              <main className="min-h-screen bg-secondary">
                <div className="p-2 md:p-4">
                  <section className="relative isolate min-h-[calc(100svh-3rem)] rounded-lg border border-border bg-background p-2 sm:min-h-[calc(100svh-5rem)] md:px-4 md:py-6">
                    <SnowfallBackground
                      {...snowfallOptions}
                      className="-z-10 rounded-[inherit]"
                    />
                    <Navbar />
                    <PageTransition effect="stack">{children}</PageTransition>
                  </section>
                </div>
              </main>
              <div className="pt-0 pb-4 px-2 md:pb-8 md:pt-0 md:px-4 bg-secondary">
                <div className="bg-background py-5 rounded-lg border border-border">
                  <MoreAppsFooter current="secret-santa">
                    <div className="mt-6">
                      <LegalLinks />
                      <p className="mt-4 px-4 text-center text-xs text-muted-foreground">
                        <a
                          className="underline underline-offset-2"
                          href="https://commons.wikimedia.org/wiki/File:Jingle_Bells_(Calm)_(ISRC_USUAN1100188).mp3"
                        >
                          Jingle Bells (Calm)
                        </a>{" "}
                        by Kevin MacLeod (Incompetech),{" "}
                        <a
                          className="underline underline-offset-2"
                          href="https://creativecommons.org/licenses/by/3.0/"
                        >
                          CC BY 3.0
                        </a>
                        . Volume adjusted and re-encoded.
                      </p>
                    </div>
                  </MoreAppsFooter>
                </div>
              </div>
              <Toaster position="top-center" />
            </Providers>
          </ConvexAuthNextjsServerProvider>
        </Suspense>
      </body>
    </html>
  );
}

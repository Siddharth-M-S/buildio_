import {
  PageTransition,
} from "@workspace/ui/components/animate-ui/components/page-transition";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { Nunito, Shantell_Sans } from "next/font/google";
import Image from "next/image";

import { EmailSignIn } from "@/components/email-sign-in";
import { GoogleSignIn } from "@/components/google-sign-in";
import { MusicControl } from "@/components/music-control";
import { Navbar } from "@/components/navbar";
import { Providers } from "@/components/providers";
import { SnowfallBackground, SnowfallShortcut } from "@/components/snowfall";
import { snowfallOptions } from "@/lib/snowfall";

import "./globals.css";

const nunito = Nunito({
  variable: "--font-cozy",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
});

const display = Shantell_Sans({
  variable: "--font-santa-display",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Secret Santa",
  description: "Build something epic. Secret Santa",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.SANTA_APP_ORIGIN,
  );

  const emailEnabled = Boolean(
    process.env.SANTA_APP_ORIGIN &&
      process.env.SANTA_GMAIL_USER?.trim() &&
      process.env.SANTA_GMAIL_APP_PASSWORD?.replace(/\s/g, "") &&
      (process.env.SANTA_EMAIL_BRIDGE_SECRET?.length ?? 0) >= 32,
  );

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-title" content="Secret Santa" />
      </head>
      <body className={`${nunito.variable} ${display.variable} font-sans antialiased`}>
        <Providers>
          <main className="santa-shell min-h-screen bg-secondary">
            <div className="p-2 md:p-4">
              <section className="sm:min-h-[calc(100svh-5rem)] min-h-[calc(100svh-3rem)] relative isolate rounded-2xl border border-border bg-background p-2 pb-[max(8rem,30vw)] shadow-sm md:rounded-3xl md:px-4 md:pt-5">
                <SnowfallBackground {...snowfallOptions} className="santa-snowfall" />
                <Navbar />
                <div className="flex flex-wrap justify-end gap-2 px-2 empty:hidden [&:not(:empty)]:pb-2">
                  <SnowfallShortcut {...snowfallOptions} />
                  <MusicControl />
                  {googleEnabled && <GoogleSignIn />}
                  {emailEnabled && <EmailSignIn />}
                </div>
                <PageTransition effect="stack">{children}</PageTransition>
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 rounded-b-[inherit]">
                  <Image
                    src="/images/pine-forest-border-v2.png"
                    alt=""
                    width={1344}
                    height={756}
                    sizes="100vw"
                    className="h-auto w-full rounded-b-[inherit]"
                  />
                </div>
              </section>
            </div>
          </main>
          <div className="pt-0 pb-4 px-2 md:pb-8 md:pt-0 md:px-4 santa-shell bg-secondary">
            <div className="bg-background py-5 rounded-lg border border-border">
              <MoreAppsFooter current="secret-santa" />
              <p className="px-4 pt-3 text-center text-xs text-muted-foreground">
                <a className="underline underline-offset-2" href="https://commons.wikimedia.org/wiki/File:Jingle_Bells_(Calm)_(ISRC_USUAN1100188).mp3">
                  Jingle Bells (Calm)
                </a>{" "}
                by Kevin MacLeod (Incompetech),{" "}
                <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/3.0/">
                  CC BY 3.0
                </a>
                . Volume adjusted and re-encoded.
              </p>
            </div>
          </div>
          <Toaster position="top-center" />
        </Providers>
      </body>
    </html>
  );
}

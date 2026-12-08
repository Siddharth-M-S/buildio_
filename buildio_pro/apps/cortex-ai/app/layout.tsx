import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Source_Sans_3, DM_Sans } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import "./globals.css";
import { cn } from "@/lib/utils";
import { QueryProvider } from "@/providers/query-provider";

const dmSansHeading = DM_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
});

const sourceSans3 = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-app-sans",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = "Cortex — AI-Powered RAG Chat";
const description =
  "Chat with your documents using retrieval-augmented generation, build AI agents, and extract structured data from documents.";

export const metadata: Metadata = {
  applicationName: "Cortex",
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "Cortex",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title,
    description:
      "Chat with your documents using retrieval-augmented generation, build AI agents, and extract structured data from documents.",
  },
  appleWebApp: {
    title: "Cortex",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        sourceSans3.variable,
        dmSansHeading.variable,
      )}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider attribute="class" disableTransitionOnChange>
          <NuqsAdapter>
            <QueryProvider>
              <main className="flex flex-1 flex-col">{children}</main>
              <Toaster position="bottom-right" />
            </QueryProvider>
          </NuqsAdapter>
        </ThemeProvider>
      </body>
    </html>
  );
}

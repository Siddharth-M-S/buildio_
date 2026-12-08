import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { DM_Sans, Space_Mono } from "next/font/google";

import { appConfig } from "@/app/appConfig";
import { Footer } from "@/components/footer";
import { Providers } from "@/components/providers";

import "./globals.css";

const fontSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontSerif = DM_Sans({
  subsets: ["latin"],
  variable: "--font-serif",
});

const fontMono = Space_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: "400",
});

const title = appConfig.name;
const description =
  "Track expenses and income, manage budgets, and understand your spending with statements and financial insights.";

export const metadata: Metadata = {
  applicationName: "Expense Tracker",
  title,
  description,
  openGraph: {
    title: "Expense Tracker",
    description,
    siteName: "Expense Tracker",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "Expense Tracker",
    description:
      "Track expenses and income, manage budgets, and understand your spending with statements and financial insights.",
  },
  appleWebApp: {
    title: "Expense Tracker",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable} antialiased`}
      >
        <Providers>{children}</Providers>
        <Footer />
        <Toaster />
      </body>
    </html>
  );
}

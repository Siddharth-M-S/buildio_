import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

const title = "Meal Card Finder";
const description =
  "Find outlets listed for the Pluxee Meal Card in Chennai, Hyderabad, Bengaluru, and Pune.";

export const metadata: Metadata = {
  metadataBase: new URL("https://buildio-meal-card-finder.netlify.app"),
  applicationName: "Meal Card Finder",
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "Meal Card Finder",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Meal Card Finder",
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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

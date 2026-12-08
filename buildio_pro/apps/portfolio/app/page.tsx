import type { Metadata } from "next";
import React from "react";

import Homepage from "./_components/home/homepage";

export const metadata: Metadata = {
  alternates: { canonical: "https://varunteja007006.netlify.app" },
};

export const dynamic = "force-dynamic";

export default function Home(): React.ReactNode {
  return <Homepage />;
}

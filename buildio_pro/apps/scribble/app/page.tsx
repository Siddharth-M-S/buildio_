import type { Metadata } from "next";

import Home from "@/components/home";

export const metadata: Metadata = {
  alternates: { canonical: "https://scribble.buildio.pro" },
};

export default function Page() {
  return <Home />;
}

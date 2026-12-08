import type { Metadata } from "next";

import Home from "@/components/home";

export const metadata: Metadata = {
  alternates: { canonical: "https://poker-planner.buildio.pro" },
};

export default function Page() {
  return <Home />;
}

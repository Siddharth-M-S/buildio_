import type { ReactNode } from "react";

import { RoomAccess } from "@/components/room-access";

export default function RoomLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const canSignIn = Boolean(
    process.env.SANTA_APP_ORIGIN &&
    (process.env.GOOGLE_CLIENT_ID || process.env.SANTA_GMAIL_USER?.trim()),
  );

  return <RoomAccess canSignIn={canSignIn}>{children}</RoomAccess>;
}

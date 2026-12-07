"use client";

import type { RoomApp } from "@workspace/games-convex-backend/convex/lib/roomApp";
import * as React from "react";

/**
 * Room games live under a per-app route prefix: poker-planner uses
 * "/room/...", scribble and secret-santa use "/rooms/...". Shared room
 * components read the prefix from this context instead of hardcoding it.
 */
const RoomConfigContext = React.createContext<{
  app: RoomApp;
  basePath: string;
} | null>(null);

export function RoomConfigProvider({
  children,
  app,
  basePath = "rooms",
}: Readonly<{
  children: React.ReactNode;
  app: RoomApp;
  basePath?: string;
}>) {
  const value = React.useMemo(() => ({ app, basePath }), [app, basePath]);

  return (
    <RoomConfigContext.Provider value={value}>
      {children}
    </RoomConfigContext.Provider>
  );
}

export function useRoomConfig() {
  const config = React.useContext(RoomConfigContext);
  if (!config) throw new Error("Room config provider is missing.");
  return config;
}

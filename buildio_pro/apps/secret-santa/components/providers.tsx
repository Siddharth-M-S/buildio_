"use client";

import { ClickEffectProvider } from "@workspace/game-ui/components/click-effect-provider";
import { RoomConfigProvider } from "@workspace/game-ui/lib/room-config";
import { UserStoreProvider } from "@workspace/game-ui/lib/store/user.store";
import { TooltipProvider } from "@workspace/ui/components/tooltip";
import { useConvexAuth } from "convex/react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import * as React from "react";

function SantaUserProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  return (
    <UserStoreProvider
      authenticatedToken={
        isLoading ? "" : isAuthenticated ? "convex-auth" : undefined
      }
    >
      {children}
    </UserStoreProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      enableColorScheme
    >
      <RoomConfigProvider app="santa">
        <SantaUserProvider>
          <TooltipProvider>
            <ClickEffectProvider>{children}</ClickEffectProvider>
          </TooltipProvider>
        </SantaUserProvider>
      </RoomConfigProvider>
    </NextThemesProvider>
  );
}

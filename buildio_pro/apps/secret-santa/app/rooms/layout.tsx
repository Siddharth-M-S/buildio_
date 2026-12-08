"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { useConvexAuth } from "convex/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { SignIn } from "@/components/sign-in";

export default function RoomLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { user, userToken } = useUserStore();
  const pathname = usePathname();
  const signedIn = (isAuthenticated || Boolean(userToken)) && user?.success;

  if (isLoading || ((isAuthenticated || userToken) && user === undefined)) {
    return (
      <div className="flex min-h-48 items-center justify-center text-muted-foreground">
        Loading your profile…
      </div>
    );
  }
  if (!signedIn) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <SignIn
          returnTo={pathname}
          className="rounded-2xl border bg-card p-6 shadow-sm"
        />
      </div>
    );
  }
  return children;
}

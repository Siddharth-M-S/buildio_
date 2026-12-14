"use client";

import { UserRegistration } from "@workspace/game-ui/components/user-registration";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import type { ReactNode } from "react";

export function RoomAccess({
  children,
  canSignIn,
}: {
  children: ReactNode;
  canSignIn: boolean;
}) {
  const { userToken, user } = useUserStore();

  if (userToken && user === undefined) {
    return (
      <p role="status" className="p-8 text-center text-muted-foreground">
        Loading your profile…
      </p>
    );
  }
  if (user?.success) return children;

  return (
    <section className="mx-auto my-8 max-w-lg space-y-4 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:my-12">
      <h1 className="text-xl font-semibold">Open your Secret Santa rooms</h1>
      {canSignIn && (
        <p className="text-sm text-muted-foreground">
          Already joined a room? Use the sign-in buttons above with your
          original account to find your rooms.
        </p>
      )}
      <details className="rounded-xl border p-4">
        <summary className="cursor-pointer font-medium">
          Continue as a guest
        </summary>
        <p className="mt-3 text-sm text-muted-foreground">
          New here? Choose a display name to create a guest profile.
        </p>
        <UserRegistration className="mt-4 w-full" joinOnRegister={false} />
      </details>
    </section>
  );
}

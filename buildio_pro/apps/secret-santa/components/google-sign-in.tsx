"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";

import { useQuery } from "convex/react";

export function GoogleSignIn() {
  const { user, userToken } = useUserStore();
  const linked = useQuery(
    api.santaGoogle.isLinked,
    user?.success ? { userToken } : "skip",
  );

  if (user?.success && linked) {
    return <Badge variant="secondary">Google connected</Badge>;
  }

  return (
    <form action="/api/google/start" method="post">
      <input
        type="hidden"
        name="guestToken"
        value={user?.success ? userToken : ""}
      />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={Boolean(
          userToken &&
          (user === undefined || (user.success && linked === undefined)),
        )}
      >
        {user?.success ? "Link Google account" : "Continue with Google"}
      </Button>
    </form>
  );
}

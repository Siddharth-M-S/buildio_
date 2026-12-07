"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { Button } from "@workspace/ui/components/button";

export function GoogleSignIn() {
  const { user, userToken } = useUserStore();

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
        disabled={Boolean(userToken && user === undefined)}
      >
        {user?.success ? "Link Google account" : "Continue with Google"}
      </Button>
    </form>
  );
}

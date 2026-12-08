"use client";

import {
  useSignInWithGoogle,
  useOauth,
} from "@convex-dev/auth/methods/google/react";
import { UserRegistration } from "@workspace/game-ui/components/user-registration";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { useConvexAuth } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function SignIn({
  className,
  returnTo = "/rooms",
}: Readonly<{ className?: string; returnTo?: string }>) {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const { isAuthenticated } = useConvexAuth();
  const { user, userToken } = useUserStore();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if ((isAuthenticated || userToken) && user?.success)
      router.replace(returnTo);
  }, [isAuthenticated, user, userToken, router, returnTo]);

  useEffect(() => {
    if (!flowError) return;
    switch (flowError.error) {
      case "ACCESS_DENIED":
        setError("Google sign-in was cancelled.");
        break;
      case "EXPIRED":
        setError("That sign-in link expired. Please try again.");
        break;
      case "INVALID_FLOW":
        setError("Sign-in could not be completed. Please try again.");
        break;
      case "OTHER_ERROR":
        setError("Google sign-in failed. Please try again.");
        break;
      default: {
        const exhaustive: never = flowError;
        setError(`Sign-in failed: ${exhaustive}`);
      }
    }
    setPending(false);
  }, [flowError]);

  const signInWithGoogle = async () => {
    setError(undefined);
    setPending(true);
    const result = await signIn();
    if (result.status === "error") {
      switch (result.userError.error) {
        case "OTHER_ERROR":
          setError("Google sign-in failed. Please try again.");
          break;
        default: {
          const exhaustive: never = result.userError.error;
          setError(`Sign-in failed: ${exhaustive}`);
        }
      }
      setPending(false);
    }
  };

  return (
    <div className={className}>
      <h3 className="mb-3 font-semibold">Continue as guest</h3>
      <UserRegistration
        className="w-full"
        joinOnRegister={returnTo === "/rooms"}
      />
      <p className="mt-2 text-xs text-muted-foreground">
        Guest access stays in this browser. Google uses a separate profile you
        can access on any device.
      </p>
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span>or</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        className="w-full"
        variant="outline"
        disabled={pending}
        onClick={signInWithGoogle}
      >
        {pending ? "Connecting to Google…" : "Continue with Google"}
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

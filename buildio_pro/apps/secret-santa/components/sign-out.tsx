"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export function SignOut() {
  const { signOut } = useAuthActions();
  const { userToken, handleSetUserToken } = useUserStore();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const isGuest = userToken !== "convex-auth";

  const signOutUser = async () => {
    setPending(true);
    try {
      if (!isGuest) await signOut();
      handleSetUserToken?.("");
      localStorage.removeItem("userToken");
      router.replace("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setPending(false);
    }
  };

  if (!userToken) return null;

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button variant="outline" size="icon" aria-label="Sign out">
            <Power />
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isGuest
              ? "Leave this browser session?"
              : "Sign out of Secret Santa?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isGuest
              ? "Guest access is stored in this browser. Clearing it means you may lose access to rooms joined with this guest profile."
              : "You can sign in again with Google to access your profile."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={signOutUser} disabled={pending}>
            {pending ? "Signing out…" : "Sign out"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

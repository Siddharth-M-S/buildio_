"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { Button } from "@workspace/ui/components/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const errors: Record<string, string> = {
  unavailable: "Google sign-in is unavailable.",
  account:
    "Google could not be linked to this profile. Try the Google account already linked to it.",
  failed: "Google sign-in did not complete. Please try again.",
};

export default function GooglePage() {
  const { handleSetUserToken } = useUserStore();
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState("Finishing Google sign-in…");

  useEffect(() => {
    if (!handleSetUserToken || started.current) return;
    started.current = true;

    async function complete() {
      const error = new URLSearchParams(window.location.search).get("error");
      if (error) {
        setMessage(Object.hasOwn(errors, error) ? errors[error]! : errors.failed!);
        return;
      }

      try {
        const response = await fetch("/api/google/session", { method: "POST" });
        const { token } = await response.json();
        if (!response.ok || typeof token !== "string")
          throw new Error("Sign-in expired");
        handleSetUserToken?.(token);
        router.replace("/rooms");
      } catch {
        setMessage(errors.failed!);
      }
    }

    void complete();
  }, [handleSetUserToken, router]);

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-4 p-8 text-center">
      <p role="status">{message}</p>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href="/">Back to home</Link>}
      />
    </div>
  );
}

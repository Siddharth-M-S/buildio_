"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { useQuery } from "convex/react";
import { CheckCircle2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Step = "email" | "code";

export function EmailSignIn() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, userToken, handleSetUserToken } = useUserStore();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<{
    id: string;
    email: string;
    guestToken?: string;
  }>();
  const [signInInstead, setSignInInstead] = useState(false);
  const [linkConflict, setLinkConflict] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const linked = useQuery(
    api.santaEmail.isLinked,
    user?.success && userToken ? { userToken } : "skip",
  );
  const isGuest = user?.success && linked === false;
  const linking = isGuest && !signInInstead;

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(
      () => setCooldown((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const reset = () => {
    setStep("email");
    setEmail("");
    setCode("");
    setChallenge(undefined);
    setSignInInstead(false);
    setLinkConflict(false);
    setError("");
  };

  const post = async (body: Record<string, string | undefined>) => {
    const response = await fetch("/api/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = (await response.json()) as {
      error?: string;
      challengeId?: string;
      token?: string;
      signInInstead?: boolean;
    };
    if (!response.ok) {
      setLinkConflict(result.signInInstead === true);
      const retryAfter = Number(response.headers.get("Retry-After"));
      if (retryAfter > 0) setCooldown(retryAfter);
      throw new Error(
        result.error || "Something went wrong. Please try again.",
      );
    }
    return result;
  };

  const requestCode = async () => {
    if (pending || cooldown > 0) return;
    setPending(true);
    setError("");
    try {
      const previous = step === "code" ? challenge : undefined;
      const address = previous?.email ?? email.trim();
      const guestToken = previous
        ? previous.guestToken
        : linking
          ? (userToken ?? undefined)
          : undefined;
      const result = await post({ email: address, guestToken });
      if (!result.challengeId)
        throw new Error("Could not start email sign-in. Please try again.");
      setChallenge({ id: result.challengeId, email: address, guestToken });
      setCode("");
      setStep("code");
      setCooldown(30);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not send the code.",
      );
    } finally {
      setPending(false);
    }
  };

  const verifyCode = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!challenge || pending) return;
    setPending(true);
    setError("");
    try {
      const result = await post({
        email: challenge.email,
        challengeId: challenge.id,
        guestToken: challenge.guestToken,
        code: code.trim(),
      });
      if (!result.token)
        throw new Error("Could not complete sign-in. Please try again.");
      handleSetUserToken?.(result.token);
      reset();
      setOpen(false);
      router.push(pathname.startsWith("/rooms/") ? pathname : "/rooms");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not verify the code.",
      );
    } finally {
      setPending(false);
    }
  };

  if (user?.success && linked) {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-green-600/25 bg-green-500/10 text-green-800 dark:text-green-300"
      >
        <CheckCircle2 aria-hidden="true" />
        Email connected
      </Badge>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (pending && !nextOpen) return;
        setOpen(nextOpen);
        if (!nextOpen) reset();
      }}
    >
      <DialogTrigger
        disabled={
          Boolean(userToken && user === undefined) ||
          Boolean(user?.success && linked === undefined)
        }
        render={<Button variant="outline" size="sm" />}
      >
        {isGuest ? "Link email" : "Continue with email"}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {step === "email"
              ? linking
                ? "Link your email"
                : "Sign in with email"
              : "Check your email"}
          </DialogTitle>
          <DialogDescription>
            {step === "email"
              ? linking
                ? "Enter your email to link it to this guest profile and keep your rooms."
                : "We’ll email you a one-time code to sign in."
              : `Enter the code we sent to ${email.trim()}.`}
          </DialogDescription>
        </DialogHeader>
        {((isGuest && step === "email" && !signInInstead) || linkConflict) && (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setSignInInstead(true);
              setStep("email");
              setChallenge(undefined);
              setLinkConflict(false);
              setCode("");
              setError("");
            }}
          >
            Sign in to an existing account
          </Button>
        )}
        {step === "email" ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void requestCode();
            }}
          >
            <Input
              aria-label="Email address"
              maxLength={254}
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button
              className="w-full"
              type="submit"
              disabled={pending || cooldown > 0}
            >
              {pending
                ? "Sending code…"
                : cooldown > 0
                  ? `Try again in ${cooldown}s`
                  : "Send code"}
            </Button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={verifyCode}>
            <Input
              aria-label="Six-digit code"
              maxLength={6}
              pattern="[0-9]{6}"
              autoComplete="one-time-code"
              inputMode="numeric"
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Enter your code"
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="w-full" type="submit" disabled={pending}>
              {pending
                ? "Verifying…"
                : challenge?.guestToken
                  ? "Link email"
                  : "Verify code"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              disabled={pending}
              onClick={() => {
                setStep("email");
                setCode("");
                setError("");
              }}
            >
              Use a different email
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              disabled={pending || cooldown > 0}
              onClick={() => void requestCode()}
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

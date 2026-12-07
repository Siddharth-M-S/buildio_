"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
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
import { useRouter } from "next/navigation";
import { useState } from "react";

type Step = "email" | "code";

export function EmailSignIn() {
  const router = useRouter();
  const { user, userToken, handleSetUserToken } = useUserStore();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isGuest = user?.success === true;

  const reset = () => {
    setStep("email");
    setEmail("");
    setCode("");
    setChallengeId("");
    setError("");
  };

  const post = async (body: Record<string, string>) => {
    const response = await fetch("/api/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...body,
        ...(isGuest && userToken ? { guestToken: userToken } : {}),
      }),
    });
    const result = (await response.json()) as {
      error?: string;
      challengeId?: string;
      token?: string;
    };
    if (!response.ok)
      throw new Error(
        result.error || "Something went wrong. Please try again.",
      );
    return result;
  };

  const requestCode = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const result = await post({ email: email.trim() });
      if (!result.challengeId)
        throw new Error("Could not start email sign-in. Please try again.");
      setChallengeId(result.challengeId);
      setStep("code");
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
    setPending(true);
    setError("");
    try {
      const result = await post({
        email: email.trim(),
        challengeId,
        code: code.trim(),
      });
      if (!result.token)
        throw new Error("Could not complete sign-in. Please try again.");
      handleSetUserToken?.(result.token);
      reset();
      setOpen(false);
      router.push("/rooms");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not verify the code.",
      );
    } finally {
      setPending(false);
    }
  };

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
        disabled={Boolean(userToken && user === undefined)}
        render={<Button variant="outline" size="sm" />}
      >
        {isGuest ? "Link email" : "Continue with email"}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {step === "email"
              ? isGuest
                ? "Link your email"
                : "Sign in with email"
              : "Check your email"}
          </DialogTitle>
          <DialogDescription>
            {step === "email"
              ? isGuest
                ? "Enter your email to link it to this guest profile and keep your rooms."
                : "We’ll email you a one-time code to sign in."
              : `Enter the code we sent to ${email.trim()}.`}
          </DialogDescription>
        </DialogHeader>
        {step === "email" ? (
          <form className="space-y-4" onSubmit={requestCode}>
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
            <Button className="w-full" type="submit" disabled={pending}>
              {pending ? "Sending code…" : "Send code"}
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
              {pending ? "Verifying…" : isGuest ? "Link email" : "Verify code"}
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
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

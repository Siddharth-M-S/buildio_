"use client";

import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { useActionState } from "react";

import { signIn } from "@/actions/auth";

type LoginFormProps = {
  defaultValues: {
    username: string;
    password: string;
  };
};

export function LoginForm({ defaultValues }: LoginFormProps) {
  const [error, action, pending] = useActionState(signIn, "");

  return (
    <form action={action} className="mt-6 space-y-4">
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="username">
          Username
        </label>
        <Input
          id="username"
          name="username"
          defaultValue={defaultValues.username}
          autoComplete="username"
          maxLength={30}
          required
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="password">
          Password
        </label>
        <Input
          id="password"
          name="password"
          defaultValue={defaultValues.password}
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
        />
      </div>
      {error && (
        <p className="pms-fade text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button className="w-full" type="submit" disabled={pending}>
        <span key={String(pending)} className="pms-fade">
          {pending ? "Logging in…" : "Log in"}
        </span>
      </Button>
    </form>
  );
}

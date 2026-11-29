import { Layers3 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/molecules/login-form";
import { demoCredentials } from "@/lib/demo-credentials";
import { getSession } from "@/lib/session";

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");

  return (
    <main className="flex min-h-svh flex-col bg-background px-5 text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center py-5">
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold"
          href="/"
        >
          <Layers3 className="size-5 text-primary" aria-hidden="true" />
          E2E PMS
        </Link>
      </header>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
        <section className="pms-enter rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Open the E2E PMS demo workspace.
          </p>
          <LoginForm defaultValues={demoCredentials} />
        </section>
      </div>
    </main>
  );
}

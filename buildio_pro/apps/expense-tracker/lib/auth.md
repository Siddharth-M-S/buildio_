# Auth protection (expense-tracker)

Uses better-auth. Client instance: `@/lib/auth-client`, server instance: `@/lib/auth` (see https://www.better-auth.com/docs/integrations/next).

This app does **not** use a Next.js middleware/proxy for auth. Instead, protection is done with route groups + a client-side session check:

- `app/(protected)/` — guarded routes. Its `layout.tsx` wraps every page in `<Protected>`.
- `app/(unprotected)/` contains public pages such as the demo. The sign-in page is at `/login` under `app/(auth)/`.

```tsx
// app/(protected)/protected.tsx
"use client";
import { GoofyLoader } from "@/components/atoms/loaders/goofy";
import Unauthorized from "@/components/organisms/auth/unauthorized";
import { useSession } from "@/lib/auth-client";

export const Protected = ({ children }: { children: React.ReactNode }) => {
  const { data, isPending } = useSession();

  if (isPending) return <GoofyLoader />;
  if (data?.user) return <>{children}</>;
  return <Unauthorized />;
};
```

### tRPC

Backend procedures are always protected via `protectedProcedure` in `lib/trpc/init.ts`, which resolves the session server-side — so API access is enforced regardless of the UI wrapper.

Any future server-side sign-in redirect should target `/login`. Next.js 16 documents request-time redirects in its [Proxy reference](https://nextjs.org/docs/app/api-reference/file-conventions/proxy).

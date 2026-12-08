---
model: gpt-6.1-sol
last-updated: 08-12-2026
user: varunteja
---

# Secret Santa login

Secret Santa offers guest access and Google sign-in. Guest access keeps the existing browser token and profile. Google uses Convex Auth 2.1.0 with an HTTP-only refresh cookie and a persistent `santa_guests` profile. Returning to the same Google account restores its rooms on another browser or device.

Guest and Google profiles are separate. Signing in with Google does not transfer a guest's rooms, wishlist or draw assignments. Existing guest profiles continue to work. Signing out clears this browser's guest credential, including any previous guest session when signing out of Google; Google users can sign in again. Profiles and room data are not deleted.

The shared `getUserFromToken` helper resolves Secret Santa's Google user from the authenticated Convex session. The frontend passes `convex-auth` only to satisfy the existing room API shape; it is not a credential. Google profiles reject browser-token authentication. Poker Planner and Scribble keep their existing guest-token behavior.

## Google setup

Create a **Web application** OAuth client under [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients). Configure the consent screen and add test users if its audience is in testing mode.

| Deployment                             | Authorized redirect URI                                            | Frontend origin                    |
| -------------------------------------- | ------------------------------------------------------------------ | ---------------------------------- |
| Development (`colorless-squirrel-700`) | `https://colorless-squirrel-700.convex.site/oauth/google/callback` | `http://localhost:3024`            |
| Production (`next-condor-138`)         | `https://next-condor-138.convex.site/oauth/google/callback`        | Secret Santa's public HTTPS origin |

Set these variables in the **selected Convex deployment's** Settings → Environment Variables:

| Variable                    | Value                                                                 |
| --------------------------- | --------------------------------------------------------------------- |
| `AUTH_GOOGLE_CLIENT_ID`     | OAuth client's ID                                                     |
| `AUTH_GOOGLE_CLIENT_SECRET` | OAuth client's secret                                                 |
| `SITE_URL`                  | Exact frontend origin, such as `http://localhost:3024` in development |

The credentials are required by `convex.config.ts`, so set them before pushing this shared backend, including when releasing another app using it. Local `.env` values are not a substitute for deployment environment variables. No JWT keys, JWKS, `@auth/core` provider or legacy `/api/auth/callback/google` route is needed.

After configuring development variables, push once from the workspace root:

```sh
pnpm --filter=@workspace/games-convex-backend exec convex dev --once
```

The frontend must use the matching `NEXT_PUBLIC_CONVEX_URL`. Start development only when needed with `pnpm --filter=secret-santa dev`, then open `http://localhost:3024`.

## Verification

Run `pnpm --filter=secret-santa test` for the offline authorization regression test. Live integration tests also require `SECRET_SANTA_TEST_CONVEX_URL` pointing at a development deployment.

After deployment, verify both login options, invited room entry, reload/session persistence, Google sign-out and re-entry, and access to the same Google rooms from a second browser. Test that another account cannot read a room's private wishlist or chat without membership.

Production `next-condor-138` and development `colorless-squirrel-700` now have the OAuth credentials configured. Production uses `SITE_URL=https://secret-santa.buildio.pro`; development uses `SITE_URL=http://localhost:3024`. Both backends have the current app-aware API. The production frontend was published to [Secret Santa](https://secret-santa.buildio.pro), with [Netlify build logs](https://app.netlify.com/projects/secret-santa-0/deploys/6b181606ea1f472fa8718535).

The initial Node proxy caused an uncaught Netlify Edge invocation error on page requests. This app has no authenticated Server Component data fetches, so the proxy was removed. The Convex Auth client refreshes tokens through `/auth/refresh`; the server provider still hydrates from cookies, and backend authorization remains enforced for every operation. Adding authenticated server-side preloads later will require a hosting-compatible strategy for refreshing before rendering.

Verified: production home and invite pages return 200 and point to production Convex; guest registration and profile lookup work on production; development guest registration, room creation and wishlist access work; Google accepts both configured callbacks; cancelling OAuth returns to the requested page. Refresh/sign-out and invalid-code, non-auth-function and cross-site rejection checks pass on the published auth endpoints. A real Google account sign-in/reload/sign-out browser check remains pending.

Production release requires the production OAuth callback, credentials and public `SITE_URL`, then the repository's documented Secret Santa release command with the shared backend. Obtain production deployment approval before publishing.

References: [Convex Auth Google OAuth](https://docs.convex.dev/auth/convex-auth/methods/oauth), [Next.js setup](https://docs.convex.dev/auth/convex-auth/ssr-nextjs/setup), [custom user tables](https://docs.convex.dev/auth/convex-auth/migrating/existing-user-data).

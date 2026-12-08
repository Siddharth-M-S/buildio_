import { setupConvexAuthNextjs } from "@convex-dev/auth/ssr/nextjs";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";

// Room data is fetched by the authenticated client. Let its built-in refresh
// flow use /auth/refresh, avoiding Netlify's incompatible Node proxy runtime.
export const { ConvexAuthNextjsServerProvider } = setupConvexAuthNextjs({
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL!,
  refreshSession: api.auth.refreshSession,
  isAuthenticated: api.auth.isAuthenticated,
});

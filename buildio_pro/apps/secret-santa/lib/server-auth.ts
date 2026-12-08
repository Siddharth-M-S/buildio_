import { setupConvexAuthServer } from "@convex-dev/auth/ssr";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";

export const auth = setupConvexAuthServer({
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL!,
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  signIn: [api.auth.completeSignInWithGoogle],
  cookieOptions: { secure: process.env.NODE_ENV === "production" },
});

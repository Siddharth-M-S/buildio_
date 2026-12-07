import { createHash, randomBytes } from "node:crypto";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";
import { type NextRequest, NextResponse } from "next/server";

const googlePath = "/api/google";
const origin = process.env.SANTA_APP_ORIGIN;
const secure = origin?.startsWith("https://") ?? true;
const cookiePrefix = secure ? "__Host-" : "";
const flowCookie = `${cookiePrefix}santa_google_flow`;
const sessionCookie = `${cookiePrefix}santa_google_session`;
const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
const bridgeSecret = process.env.SANTA_GOOGLE_BRIDGE_SECRET;
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

type RouteContext = { params: Promise<{ step: string }> };

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    maxAge,
    path: "/",
  };
}

function finish(error?: string) {
  const url = new URL("/google", origin);
  if (error) url.searchParams.set("error", error);
  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.cookies.set(flowCookie, "", cookieOptions(0));
  response.cookies.set(sessionCookie, "", cookieOptions(0));
  return response;
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { step } = await context.params;
  if (!origin || request.headers.get("origin") !== origin) {
    return new NextResponse(null, { status: 403 });
  }

  if (step === "session") {
    const token = request.cookies.get(sessionCookie)?.value;
    const response = NextResponse.json(
      { token },
      {
        status: token ? 200 : 401,
        headers: { "Cache-Control": "no-store" },
      },
    );
    response.cookies.set(sessionCookie, "", cookieOptions(0));
    return response;
  }

  if (step !== "start") return new NextResponse(null, { status: 404 });
  if (!clientId || !clientSecret || !bridgeSecret || !convexUrl)
    return finish("unavailable");
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const form = await request.formData();
  const guestToken = form.get("guestToken");
  if (
    guestToken !== null &&
    (typeof guestToken !== "string" || guestToken.length > 128)
  ) {
    return finish("failed");
  }

  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}${googlePath}/callback`,
    response_type: "code",
    scope: "openid profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  const response = NextResponse.redirect(authorize, 303);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(
    flowCookie,
    JSON.stringify({ state, verifier, guestToken }),
    cookieOptions(600),
  );
  response.cookies.set(sessionCookie, "", cookieOptions(0));
  return response;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { step } = await context.params;
  if (
    step !== "callback" ||
    !origin ||
    !clientId ||
    !clientSecret ||
    !bridgeSecret ||
    !convexUrl
  ) {
    return new NextResponse(null, { status: 404 });
  }
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const flow = request.cookies.get(flowCookie)?.value;
  if (!code || !state || !flow) return finish("failed");

  try {
    const attempt = JSON.parse(flow) as {
      state: string;
      verifier: string;
      guestToken: string | null;
    };
    if (state !== attempt.state) return finish("failed");

    const tokens = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}${googlePath}/callback`,
        grant_type: "authorization_code",
        code_verifier: attempt.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokens.ok) return finish("failed");
    const { access_token: accessToken } = await tokens.json();
    if (typeof accessToken !== "string") return finish("failed");

    const profile = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!profile.ok) return finish("failed");
    const { sub, name } = await profile.json();
    if (typeof sub !== "string") return finish("failed");

    const client = new ConvexHttpClient(convexUrl);
    const token = await client.mutation(api.santaGoogle.complete, {
      bridgeSecret,
      subject: sub,
      name: typeof name === "string" ? name : "",
      guestToken: attempt.guestToken || undefined,
    });
    const response = finish();
    response.cookies.set(sessionCookie, token, cookieOptions(120));
    return response;
  } catch (error) {
    return finish(error instanceof ConvexError ? "account" : "failed");
  }
}

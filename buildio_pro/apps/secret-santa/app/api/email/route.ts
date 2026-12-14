import { createHmac, randomInt, randomUUID } from "node:crypto";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";
import { NextResponse, type NextRequest } from "next/server";
import { createTransport } from "nodemailer";
import { z } from "zod";

const emailBody = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  guestToken: z.string().max(128).optional(),
  challengeId: z.uuid().optional(),
  code: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
});

function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  const origin = process.env.SANTA_APP_ORIGIN;
  const bridgeSecret = process.env.SANTA_EMAIL_BRIDGE_SECRET;
  const gmailUser = process.env.SANTA_GMAIL_USER?.trim();
  const gmailPassword = process.env.SANTA_GMAIL_APP_PASSWORD?.replace(
    /\s/g,
    "",
  );
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!origin || request.headers.get("origin") !== origin) {
    return reply({ error: "This request must come from Secret Santa." }, 403);
  }
  if (
    !bridgeSecret ||
    bridgeSecret.length < 32 ||
    !gmailUser ||
    !gmailPassword ||
    !convexUrl
  ) {
    return reply({ error: "Email sign-in is unavailable." }, 503);
  }

  const body = emailBody.safeParse(await request.json().catch(() => null));
  if (
    !body.success ||
    Boolean(body.data.code) !== Boolean(body.data.challengeId)
  ) {
    return reply(
      {
        error:
          "Enter a valid email address and, if requested, a six-digit code.",
      },
      400,
    );
  }

  const { email, guestToken } = body.data;
  const challengeId = body.data.challengeId ?? randomUUID();
  const code =
    body.data.code ?? randomInt(0, 1_000_000).toString().padStart(6, "0");
  const digest = createHmac("sha256", bridgeSecret)
    .update(JSON.stringify([challengeId, email, code]))
    .digest("hex");
  const client = new ConvexHttpClient(convexUrl);
  const args = {
    bridgeSecret,
    challengeId,
    email,
    digest,
    guestToken: guestToken || undefined,
  };

  try {
    if (body.data.code) {
      const token = await client.mutation(api.santaEmail.verifyCode, args);
      return token
        ? reply({ token })
        : reply(
            {
              error:
                "This code is incorrect or expired. Try the latest code or request a new one.",
            },
            400,
          );
    }

    const allowed = await client.mutation(api.santaEmail.requestCode, args);
    if (!allowed)
      return reply(
        { error: "Too many codes requested. Try again later." },
        429,
      );
    const smtp = createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPassword },
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
    });
    try {
      await smtp.sendMail({
        from: { name: "Secret Santa", address: gmailUser },
        to: email,
        subject: "Your Secret Santa sign-in code",
        text: `Your Secret Santa code is ${code}. It expires in 10 minutes. If you did not request it, you can ignore this email.`,
      });
    } catch {
      return reply(
        { error: "Could not send a code. Try again in a minute." },
        502,
      );
    }
    return reply({ challengeId });
  } catch (cause) {
    if (cause instanceof ConvexError) {
      if (cause.data === "EMAIL_ALREADY_LINKED")
        return reply(
          {
            error:
              "This email belongs to another Secret Santa profile. Choose Sign in to an existing account to open that profile.",
            signInInstead: true,
          },
          409,
        );
      if (cause.data === "PROFILE_ALREADY_LINKED")
        return reply(
          {
            error:
              "This profile already has an email. Choose Sign in to an existing account to switch profiles.",
            signInInstead: true,
          },
          409,
        );
    }
    return reply(
      { error: "Email sign-in could not be completed. Try again." },
      502,
    );
  }
}

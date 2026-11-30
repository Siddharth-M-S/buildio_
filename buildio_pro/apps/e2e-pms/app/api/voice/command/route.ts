import { NextResponse } from "next/server";

import { getSession } from "@/lib/session";
import { voiceSources } from "@/lib/voice-command";
import { saveVoiceCommand } from "@/lib/voice-command-history";
import { isCrossOrigin, readBoundedBody } from "@/lib/voice-request";

import { commandError, resolveSubmittedCommand } from "./resolve-command";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const submittedAt = new Date();
  if (isCrossOrigin(request))
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403 },
    );

  const session = await getSession();
  if (!session)
    return NextResponse.json(
      { error: "Please sign in to run voice commands." },
      { status: 401 },
    );
  let input: unknown;
  try {
    const body = await readBoundedBody(request, 8_192);
    if (!body)
      return NextResponse.json(
        { error: "Voice command is too long." },
        { status: 413 },
      );
    input = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return NextResponse.json(
      { error: "Could not read the voice command." },
      { status: 400 },
    );
  }

  if (
    !input ||
    typeof input !== "object" ||
    !("text" in input) ||
    typeof input.text !== "string" ||
    !input.text.trim() ||
    input.text.length > 1500 ||
    !("source" in input) ||
    !voiceSources.some((source) => source === input.source)
  ) {
    return NextResponse.json(
      { error: "Enter a voice command of up to 1,500 characters." },
      { status: 400 },
    );
  }

  const { outcome, response } = await resolveSubmittedCommand({
    text: input.text.trim(),
    pathname: "pathname" in input ? input.pathname : undefined,
    source: String(input.source),
    userId: session.user.id,
    signal: request.signal,
  }).catch(() =>
    request.signal.aborted
      ? commandError("The voice command was cancelled.", 499, "cancelled")
      : commandError("Could not run the voice command. Try again.", 500),
  );
  try {
    await saveVoiceCommand({
      userId: session.user.id,
      text: input.text,
      submittedAt,
      timeZone: "timeZone" in input ? input.timeZone : undefined,
      outcome,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not save the command to history. Try again." },
      { status: 503 },
    );
  }
  return response;
}

type ParseResult = { href: string } | { error: string };

export const exampleRfqCommand = "Show open RFQs for Chennai";

export function parseRfqCommand(
  command: string,
  { plants, statuses }: { plants: string[]; statuses: string[] },
): ParseResult {
  const normalized = command
    .trim()
    .replace(/[.!?]+$/, "")
    .trim()
    .replace(/\s+/g, " ");
  const match =
    /^(?:show(?: me)?|i (?:would like|want) to see) (?:the )?(?:(.+?) )??r\s*f\s*qs?(?: that are (.+?))?(?: (?:for|in) (.+))?$/i.exec(
      normalized,
    );
  if (!match)
    return {
      error:
        "I couldn’t match this command. Try the example or edit your request.",
    };

  const [, statusBefore, statusAfter, requestedPlant] = match;
  if (statusBefore && statusAfter)
    return { error: "Use one RFQ status per command." };

  const requestedStatus = statusBefore ?? statusAfter;
  const plant = plants.find(
    (value) => value.toLowerCase() === requestedPlant?.toLowerCase(),
  );
  const status = statuses.find(
    (value) => value.toLowerCase() === requestedStatus?.toLowerCase(),
  );

  if (requestedPlant && !plant)
    return {
      error: `Unknown plant ${requestedPlant}. Check the city name or try the example.`,
    };
  if (requestedStatus && !status)
    return {
      error: `Unknown status ${requestedStatus}. Choose from ${statuses.join(", ")}.`,
    };

  const params = new URLSearchParams();
  if (plant) params.set("plant", plant);
  if (status) params.set("status", status);
  return { href: params.size ? `/rfqs?${params}` : "/rfqs" };
}

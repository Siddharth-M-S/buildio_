import { parseRfqCommand } from "./rfq-command.ts";
import { parseRfqFilters } from "./rfq-filters.ts";
import { filterValue, type getVoicePages } from "./workspace-filters.ts";

type VoicePages = ReturnType<typeof getVoicePages>;

export type VoiceAction = {
  action: "navigate" | "clarify";
  page: string | null;
  filters: { name: string; value: string }[];
  advancedRfq: {
    plants: string[];
    dueFrom: string | null;
    dueTo: string | null;
    maxSupplierResponses: number | null;
  } | null;
  question: string | null;
};

export const voiceSources = [
  "browser",
  "ai",
  "compare-browser",
  "compare-ai",
] as const;
export type VoiceSource = (typeof voiceSources)[number];

export function resolveLocalVoiceCommand(text: string, pages: VoicePages) {
  const normalized = text
    .toLowerCase()
    .replace(/[.!?]+$/, "")
    .trim();
  const destination =
    /^(?:open|go to|show(?: me)?|take me to) (?:the )?(.+?)(?: page)?$/.exec(
      normalized.replace(/\s+/g, " "),
    )?.[1];
  const page = pages.find(
    ({ path, label }) =>
      destination === path.slice(1) ||
      destination === label.toLowerCase().replace(/ \([^)]*\)$/, ""),
  );
  if (page) return page.path;

  const rfq = pages.find(({ path }) => path === "/rfqs");
  const plant = rfq?.filters.find(({ name }) => name === "plant");
  const status = rfq?.filters.find(({ name }) => name === "status");
  if (!plant || !("options" in plant) || !status || !("options" in status))
    return;

  const result = parseRfqCommand(
    normalized.replace(/\brequests for quotes\b/, "rfqs"),
    {
      plants: plant.options.map(({ value }) => value),
      statuses: status.options.map(({ value }) => value),
    },
  );
  if ("href" in result) return result.href;
}

export function resolveVoiceAction(action: unknown, pages: VoicePages) {
  if (!action || typeof action !== "object" || !("action" in action))
    throw new Error("Invalid voice action.");
  if (action.action === "clarify") {
    const question =
      "question" in action && typeof action.question === "string"
        ? action.question.trim().slice(0, 240)
        : "";
    return {
      clarification: question || "Which page or filters would you like to use?",
    };
  }
  if (
    action.action !== "navigate" ||
    !("page" in action) ||
    !("filters" in action) ||
    !Array.isArray(action.filters)
  )
    throw new Error("Invalid navigation action.");

  const requestedPage = action.page;

  const page = pages.find(({ path }) => path === requestedPage);
  if (!page)
    return { clarification: "Which workspace page would you like to open?" };

  const params = new URLSearchParams();
  const filtersUsed: Record<string, string> = {};
  for (const filter of action.filters as unknown[]) {
    if (
      !filter ||
      typeof filter !== "object" ||
      !("name" in filter) ||
      typeof filter.name !== "string" ||
      !("value" in filter)
    )
      throw new Error("Invalid voice filter.");
    const { name, value } = filter;
    const field = page.filters.find((filter) => filter.name === name);
    const validated = field && filterValue(field, value);
    if (!field || !validated || params.has(name)) {
      return {
        clarification: field
          ? `Which value should I use for ${field.label}?`
          : `Which filters would you like to apply on ${page.label}?`,
      };
    }
    params.set(name, validated);
    filtersUsed[name] =
      "options" in field ? validated : `[${validated.length} characters]`;
  }

  const advanced = "advancedRfq" in action ? action.advancedRfq : null;
  if (advanced != null) {
    if (
      page.path !== "/rfqs" ||
      typeof advanced !== "object" ||
      Array.isArray(advanced)
    ) {
      return {
        clarification: "Advanced filters are available on the RFQ page.",
      };
    }
    const parsed = parseRfqFilters({
      ...Object.fromEntries(params),
      plants: "plants" in advanced ? advanced.plants : undefined,
      dueFrom: "dueFrom" in advanced ? advanced.dueFrom : undefined,
      dueTo: "dueTo" in advanced ? advanced.dueTo : undefined,
      maxSupplierResponses:
        "maxSupplierResponses" in advanced
          ? advanced.maxSupplierResponses
          : undefined,
    });
    if (!parsed.values) {
      return { clarification: Object.values(parsed.fields)[0] };
    }
    const { plants, dueFrom, dueTo, maxSupplierResponses } = parsed.values;
    return {
      href: page.path,
      rfqFilters: parsed.values,
      audit: {
        page: page.path,
        filters: filtersUsed,
        advancedRfq: { plants, dueFrom, dueTo, maxSupplierResponses },
      },
    };
  }

  return {
    href: params.size ? `${page.path}?${params}` : page.path,
    audit: { page: page.path, filters: filtersUsed },
  };
}

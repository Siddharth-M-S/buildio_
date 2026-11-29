import { db } from "./database.ts";
import {
  isGatewayModelId,
  voiceSettingsOptions,
  type VoiceModelOption,
  type VoiceModelOptions,
} from "./voice-settings.ts";

const catalogUrl = "https://ai-gateway.vercel.sh/v1/models";
const refreshInterval = 60 * 60 * 1000;

db.exec(`
  CREATE TABLE IF NOT EXISTS voice_model_catalog (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    updated_at INTEGER NOT NULL,
    models TEXT NOT NULL
  );
`);

type GatewayModel = {
  id: string;
  name: string;
  description?: string | null;
  type: string;
  tags?: string[];
  supported_specifications?: string[];
  pricing?: Record<string, unknown> | null;
};

type Catalog = { options: VoiceModelOptions; updatedAt: number | null };
const defaults: Catalog = { options: voiceSettingsOptions, updatedAt: null };
let cached: Catalog = defaults;
let refresh: Promise<Catalog> | undefined;
let retryAfter = 0;

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 4,
});

function formatRate(value: unknown, units: number) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim()))
    return;
  const amount = Number(value) * units;
  if (!Number.isFinite(amount) || amount < 0) return;
  return amount > 0 && amount < 0.0001 ? "<$0.0001" : usd.format(amount);
}

function modelPrice(model: GatewayModel) {
  const { pricing } = model;
  if (!pricing) return;

  const prefix = pricing.varies_by_provider === true ? "From " : "";
  if (model.type === "transcription") {
    const duration = formatRate(
      pricing.transcription_duration_cost_per_second,
      3_600,
    );
    if (duration) return `${prefix}${duration} per audio hour`;
  }

  const audio =
    model.type === "transcription"
      ? formatRate(pricing.audio_input_token_cost, 1_000_000)
      : undefined;
  const input = audio ?? formatRate(pricing.input, 1_000_000);
  const output = formatRate(pricing.output, 1_000_000);
  const rates = [
    input && `${input} ${audio ? "audio input" : "input"}`,
    output && `${output} output`,
  ].filter(Boolean);
  if (rates.length) return `${prefix}${rates.join(" · ")} per 1M tokens`;
}

function toOptions(models: GatewayModel[]): VoiceModelOptions {
  const transcription: VoiceModelOption[] = [];
  const command: VoiceModelOption[] = [];

  for (const model of models) {
    if (!model.supported_specifications?.includes("v4")) continue;
    const tags = model.tags ?? [];
    const batch =
      model.type === "transcription" &&
      !tags.includes("websocket-transcription");
    const actions =
      model.type === "language" && tags.includes("structured-output");
    if (!batch && !actions) continue;

    (batch ? transcription : command).push({
      value: model.id,
      label: model.name,
      description: model.description?.trim().slice(0, 180) || undefined,
      price: modelPrice(model),
      free: tags.includes("free"),
      fast: tags.includes("fast"),
    });
  }

  const sortOptions = (a: VoiceModelOption, b: VoiceModelOption) =>
    Number(Boolean(b.free)) - Number(Boolean(a.free)) ||
    Number(Boolean(b.fast)) - Number(Boolean(a.fast)) ||
    a.label.localeCompare(b.label);

  return {
    browser: voiceSettingsOptions.browser,
    transcription: transcription.sort(sortOptions),
    command: command.sort(sortOptions),
  };
}

function readCatalog(): Catalog {
  const snapshot = db
    .prepare(
      `
    SELECT updated_at, CASE WHEN updated_at <> ? THEN models END AS models
    FROM voice_model_catalog WHERE id = 1
  `,
    )
    .get(cached.updatedAt ?? -1);
  if (!snapshot) return defaults;
  if (snapshot.models === null) return cached;
  cached = {
    updatedAt: Number(snapshot.updated_at),
    options: toOptions(JSON.parse(String(snapshot.models)) as GatewayModel[]),
  };
  return cached;
}

function isGatewayModel(model: unknown): model is GatewayModel {
  if (!model || typeof model !== "object") return false;
  const {
    id,
    name,
    type,
    description,
    tags,
    supported_specifications,
    pricing,
  } = model as Record<string, unknown>;
  return (
    isGatewayModelId(id) &&
    typeof name === "string" &&
    typeof type === "string" &&
    (description == null || typeof description === "string") &&
    (pricing == null || typeof pricing === "object") &&
    (tags == null || Array.isArray(tags)) &&
    (supported_specifications == null ||
      Array.isArray(supported_specifications))
  );
}

async function refreshCatalog(previous: Catalog): Promise<Catalog> {
  try {
    const response = await fetch(catalogUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Model catalog unavailable.");
    const { data } = (await response.json()) as { data?: unknown };
    if (!Array.isArray(data) || !data.length || !data.every(isGatewayModel)) {
      throw new Error("Invalid model catalog.");
    }

    db.prepare(
      `
      INSERT INTO voice_model_catalog (id, updated_at, models) VALUES (1, ?, ?)
      ON CONFLICT (id) DO UPDATE SET updated_at = excluded.updated_at, models = excluded.models
      WHERE voice_model_catalog.updated_at <= excluded.updated_at - ?
    `,
    ).run(Date.now(), JSON.stringify(data), refreshInterval);
    return readCatalog();
  } catch {
    retryAfter = Date.now() + 60_000;
    return previous;
  }
}

export async function getVoiceModelOptions(): Promise<Catalog> {
  const catalog = readCatalog();
  if (Date.now() < retryAfter || isFresh(catalog)) {
    return catalog;
  }

  refresh ??= refreshCatalog(catalog).finally(() => {
    refresh = undefined;
  });
  return refresh;
}

function isFresh({ updatedAt }: Catalog) {
  return updatedAt !== null && Date.now() - updatedAt < refreshInterval;
}

export async function getVoiceModel(
  operation: "transcription" | "command",
  modelId: string,
) {
  const known = readCatalog().options[operation].find(
    ({ value }) => value === modelId,
  );
  if (known) return { option: known, catalogUnavailable: false };
  const catalog = await getVoiceModelOptions();
  return {
    option: catalog.options[operation].find(({ value }) => value === modelId),
    catalogUnavailable: !isFresh(catalog),
  };
}

import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

process.env.E2E_PMS_DATABASE_PATH = ":memory:";

const { getAiAudit, startAiAudit } = await import("./ai-audit.ts");
const { db } = await import("./database.ts");
const { applyRfqFilters, readRfqView } = await import("./rfq-filter-views.ts");
const { parseRfqFilters } = await import("./rfq-filters.ts");
const { getRfqs } = await import("./rfqs.ts");
const { resolveLocalVoiceCommand, resolveVoiceAction } =
  await import("./voice-command.ts");
const { getVoicePages, readFilters } = await import("./workspace-filters.ts");
const { getVoiceModel, getVoiceModelOptions } = await import("./voice-model-catalog.ts");
const { defaultVoiceSettings, parseVoiceSettings } = await import("./voice-settings.ts");
const pages = getVoicePages();

test("voice preferences accept the browser mode and Gateway model IDs", () => {
  assert.equal(defaultVoiceSettings.command, "alibaba/qwen3.7-flash");
  const saved = {
    browser: "on-device",
    transcription: "openai/gpt-4o-mini-transcribe",
    command: "openai/gpt-5-mini",
  };
  assert.deepEqual(
    parseVoiceSettings(defaultVoiceSettings),
    defaultVoiceSettings,
  );
  assert.deepEqual(parseVoiceSettings(JSON.parse(JSON.stringify(saved))), saved);
  const luna = { ...saved, command: "openai/gpt-6-luna" };
  assert.deepEqual(parseVoiceSettings(luna), luna);
  assert.deepEqual(
    parseVoiceSettings({ ...saved, command: "reflection/beam-free" }),
    { ...saved, command: defaultVoiceSettings.command },
  );
  assert.equal(parseVoiceSettings({ ...saved, command: "arbitrary-id" }), undefined);
  assert.equal(parseVoiceSettings({ ...saved, browser: "remote-model" }), undefined);
});

test("the full catalog is cached for an hour and model choices match their operation", async (t) => {
  const model = (id, type, tags = [], pricing = null) => ({
    id, name: id, type, tags, pricing, supported_specifications: ["v4"],
  });
  const data = [
    model("demo/voice-duration", "transcription", [], {
      input: "0", transcription_duration_cost_per_second: "0.00002778",
    }),
    model("demo/voice-tokens", "transcription", [], {
      input: "0", audio_input_token_cost: "0.00000125", output: "0.000005",
    }),
    model("demo/live", "transcription", ["websocket-transcription"]),
    model("demo/action", "language", ["structured-output", "fast", "free"], { input: "0", output: "0" }),
    model("demo/paid-action", "language", ["structured-output"], {
      input: "0.00000025", output: "0.000002", varies_by_provider: true,
    }),
    model("demo/chat", "language"),
    model("demo/embedding", "embedding"),
  ];
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ data }));
  const [first, second] = await Promise.all([getVoiceModelOptions(), getVoiceModelOptions()]);
  assert.deepEqual(first, second);
  assert.deepEqual(first.options.transcription.map(({ value, price }) => [value, price]), [
    ["demo/voice-duration", "$0.10 per audio hour"],
    ["demo/voice-tokens", "$1.25 audio input · $5.00 output per 1M tokens"],
  ]);
  assert.deepEqual(first.options.command.map(({ value, price }) => [value, price]), [
    ["demo/action", "$0.00 input · $0.00 output per 1M tokens"],
    ["demo/paid-action", "From $0.25 input · $2.00 output per 1M tokens"],
  ]);
  assert.equal((await getVoiceModel("command", "demo/action")).option?.free, true);
  assert.deepEqual(await getVoiceModel("command", "demo/voice-duration"), {
    option: undefined, catalogUnavailable: false,
  });
  assert.equal(fetch.mock.callCount(), 1);
  const row = db.prepare("SELECT models FROM voice_model_catalog WHERE id = 1").get();
  assert.deepEqual(JSON.parse(row.models), data);

  const expired = Date.now() - 3_601_000;
  db.prepare("UPDATE voice_model_catalog SET updated_at = ?").run(expired);
  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.deepEqual(await getVoiceModelOptions(), { ...first, updatedAt: expired });
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual(await getVoiceModel("command", "demo/new-model"), {
    option: undefined, catalogUnavailable: true,
  });
  assert.deepEqual(await getVoiceModelOptions(), { ...first, updatedAt: expired });
  assert.equal(fetch.mock.callCount(), 2);
});

test("standard navigation and RFQ commands can run locally", () => {
  assert.equal(
    resolveLocalVoiceCommand("Go to the Dashboard.", pages),
    "/dashboard",
  );
  assert.equal(
    resolveLocalVoiceCommand("Show open requests for quotes in Pune", pages),
    "/rfqs?plant=Pune&status=Open",
  );
  assert.equal(
    resolveLocalVoiceCommand("Show open RFQs in Atlantis", pages),
    undefined,
  );
  assert.equal(
    resolveLocalVoiceCommand("Show RFQs with no responses", pages),
    undefined,
  );
});

test("commands and forms use the same filter definitions", () => {
  const rfqs = pages.find(({ path }) => path === "/rfqs");
  const result = resolveVoiceAction(
    {
      action: "navigate",
      page: rfqs.path,
      filters: [
        { name: "plant", value: "Chennai" },
        { name: "status", value: "Open" },
        { name: "q", value: "Brake + caliper" },
      ],
    },
    pages,
  );
  const url = new URL(result.href, "https://example.test");
  assert.equal(url.pathname, "/rfqs");
  assert.deepEqual(
    readFilters(rfqs.filters, Object.fromEntries(url.searchParams)),
    {
      q: "Brake + caliper",
      plant: "Chennai",
      status: "Open",
    },
  );
  assert.equal(result.audit.filters.q, "[15 characters]");
});

test("unsupported or ambiguous actions cannot navigate", () => {
  const navigate = {
    action: "navigate",
    page: "/rfqs",
    filters: [{ name: "plant", value: "London" }],
  };
  assert.ok(resolveVoiceAction(navigate, pages).clarification);
  assert.ok(
    resolveVoiceAction({ ...navigate, page: "https://example.test" }, pages)
      .clarification,
  );
  assert.ok(
    resolveVoiceAction(
      {
        ...navigate,
        filters: [
          { name: "plant", value: "Chennai" },
          { name: "plant", value: "Pune" },
        ],
      },
      pages,
    ).clarification,
  );
  assert.throws(() =>
    resolveVoiceAction({ ...navigate, action: "delete" }, pages),
  );
});

test("advanced RFQ commands and form values resolve to shareable filters", async () => {
  const advanced = {
    plants: ["Pune", "Chennai"],
    dueFrom: "2026-01-01",
    dueTo: "2026-12-31",
    maxSupplierResponses: 0,
  };
  const action = {
    action: "navigate",
    page: "/rfqs",
    filters: [{ name: "status", value: "Open" }],
    advancedRfq: advanced,
  };
  const manual = parseRfqFilters({
    ...advanced,
    status: "Open",
    maxSupplierResponses: "0",
  });
  const command = resolveVoiceAction(action, pages);
  assert.deepEqual(command.rfqFilters, manual.values);
  const href = await applyRfqFilters(command.rfqFilters);
  const id = new URL(href, "https://example.test").searchParams.get("view");
  assert.ok(id);
  assert.deepEqual(await readRfqView(id), manual.values);

  const results = getRfqs(await readRfqView(id));
  assert.ok(results.total > 0);
  assert.ok(results.records.every((rfq) =>
    advanced.plants.includes(rfq.plant) && rfq.status === "Open" &&
    rfq.dueOn >= advanced.dueFrom && rfq.dueOn <= advanced.dueTo &&
    rfq.supplierResponses === 0,
  ));
  assert.notEqual(await applyRfqFilters({ ...manual.values, dueTo: "2026-12-30" }), href);
  assert.deepEqual(await readRfqView(id), manual.values);
  assert.equal(await readRfqView("unknown"), undefined);
  assert.equal(await applyRfqFilters({ status: "Open" }), "/rfqs?status=Open");
  assert.ok(parseRfqFilters({ ...advanced, dueTo: "2025-01-01" }).fields.dueTo);
  assert.ok(parseRfqFilters({ ...advanced, dueTo: "2026-02-30" }).fields.dueTo);
  assert.ok(parseRfqFilters({ ...advanced, maxSupplierResponses: -1 }).fields.maxSupplierResponses);
  assert.ok(resolveVoiceAction({ ...action, advancedRfq: { ...advanced, plants: ["London"] } }, pages).clarification);
  assert.ok(resolveVoiceAction({ ...action, page: "/dashboard", filters: [] }, pages).clarification);
});

test("audit records calls and scopes history to the caller", async () => {
  const finish = await startAiAudit({
    userId: "one",
    operation: "voice-command",
    model: "openai/test",
    details: { transcriptCharacters: 20 },
  });
  assert.equal((await getAiAudit("one", 1)).rows[0].outcome, "pending");
  await finish(
    "clarification",
    {},
    {
      inputTokens: 100,
      outputTokens: 20,
      totalTokens: 120,
      inputTokenDetails: { cacheReadTokens: 10 },
      outputTokenDetails: {},
    },
    {
      gateway: {
        generationId: "test-gen",
        cost: "0.00002",
        routing: { finalProvider: "test-provider" },
      },
    },
  );
  const row = (await getAiAudit("one", 1)).rows[0];
  assert.equal(row.outcome, "clarification");
  assert.equal(row.provider, "test-provider");
  assert.equal(row.cost_usd, "0.00002");
  assert.equal(row.total_tokens, 120);
  assert.equal(JSON.parse(row.details).cachedTokens, 10);
  assert.ok(row.latency_ms >= 0);
  assert.equal((await getAiAudit("two", 1)).total, 0);
});

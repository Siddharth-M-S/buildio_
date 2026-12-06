import assert from "node:assert/strict";

import { MockLanguageModelV4 } from "ai/test";

import type { ToolDefinition } from "./contract";
import {
  previewConnectorTool,
  runSavedConnectorTool,
  saveConnectorToolRevision,
} from "./saved-tools";
import { draftConnectorTool, listConnectorTools } from "./tool-editor";
import { loadToolSchema } from "./tool-editor-schema";
import type { OwnerRequest } from "./tool-source";

export async function verifyConnectorEditor(
  request: OwnerRequest,
  definition: ToolDefinition,
  memberId: string,
  liveAi: boolean,
) {
  const schema = await loadToolSchema(request);
  const orders = schema.tables.find(({ name }) => name === "orders")!;
  const customers = schema.tables.find(({ name }) => name === "customers")!;
  assert.ok(orders && customers);
  assert.equal(
    customers.columns.find(({ name }) => name === "email")?.canReturn,
    false,
  );
  assert.ok(
    schema.relationships.some(
      (relationship) =>
        relationship.tableId === orders.id &&
        relationship.parentTableId === customers.id &&
        relationship.on.some(
          ({ column, parentColumn }) =>
            column === "customer_id" && parentColumn === "id",
        ),
    ),
  );
  await assert.rejects(loadToolSchema({ ...request, userId: memberId }), {
    code: "forbidden",
  });

  const sample = { email: "semantic-context-fixture@example.com" };
  const draft = { ...request, definition, arguments: sample };
  const before = await listConnectorTools(request, 1);
  const result = await previewConnectorTool(draft);
  assert.equal(
    result.sections.find(({ name }) => name === "recent_orders")?.rowCount,
    10,
  );
  assert.equal((await listConnectorTools(request, 1)).total, before.total);
  await assert.rejects(
    saveConnectorToolRevision({ ...draft, test: { arguments: { email: "" } } }),
    { code: "invalid_arguments" },
  );
  assert.equal((await listConnectorTools(request, 1)).total, before.total);
  const saved = await saveConnectorToolRevision({ ...draft, test: draft });
  const latest = (await listConnectorTools(request, 1)).tools.find(
    ({ toolId }) => toolId === saved.toolId,
  );
  assert.ok(latest?.testedAt);
  assert.equal(latest.revisionId, saved.revisionId);
  assert.deepEqual(latest.definition, definition);
  assert.ok(!JSON.stringify(latest).includes(sample.email));
  assert.deepEqual(
    await runSavedConnectorTool({ ...request, ...saved, arguments: sample }),
    result,
  );

  const generated = await draftConnectorTool(
    {
      ...request,
      prompt:
        "Given a customer email, find one customer by exact email and return just their name with the output key name. Use email as the only input.",
      selection: [{ tableId: customers.id, columns: ["email", "name"] }],
      relationshipIds: [],
    },
    AbortSignal.timeout(28000),
    liveAi ? undefined : mockDraft(customers.id, sample.email),
  );
  assert.ok(generated.definition);
  if (!liveAi) assert.equal(generated.unresolved.length, 1);
  const input = generated.definition.inputs[0]!;
  const preview = await previewConnectorTool({
    ...request,
    definition: generated.definition,
    arguments: { [input.name]: sample.email },
  });
  assert.equal(preview.sections[0]?.rows[0]?.name, "Mira Chen");
  const generatedRevision = await saveConnectorToolRevision({
    ...request,
    definition: generated.definition,
    test: { arguments: { [input.name]: sample.email } },
  });
  assert.ok(
    (await listConnectorTools(request, 1)).tools.find(
      ({ toolId }) => toolId === generatedRevision.toolId,
    )?.testedAt,
  );
}

function mockDraft(tableId: string, sampleEmail: string) {
  const definition: ToolDefinition = {
    name: "Customer name",
    description: "Return a customer name given an email.",
    inputs: [{ name: "email", type: "email" }],
    sections: [
      {
        name: "customer",
        tableId,
        limit: 1,
        sort: [],
        fields: [
          { name: "name", column: "name" },
          { name: "city", column: "city" },
        ],
        filters: [
          {
            column: "email",
            operator: "eq",
            value: { kind: "input", name: "email" },
          },
        ],
      },
    ],
  };
  return new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      const serialized = JSON.stringify(prompt);
      assert.ok(serialized.includes(tableId));
      assert.ok(!serialized.includes(sampleEmail));
      assert.ok(!serialized.includes("city"));
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ definition, unresolved: [] }),
          },
        ],
        finishReason: { unified: "stop", raw: "stop" },
        warnings: [],
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 1, text: 1, reasoning: 0 },
        },
      };
    },
  });
}

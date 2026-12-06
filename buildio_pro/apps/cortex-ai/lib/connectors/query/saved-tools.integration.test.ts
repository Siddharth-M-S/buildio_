import assert from "node:assert/strict";
import { test } from "node:test";

import { eq } from "drizzle-orm";
import { Client, escapeIdentifier } from "pg";

import { encryptSecret } from "@/lib/connectors/crypto";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";
import { connections } from "@/lib/db/schema/connections";
import { connectorTables } from "@/lib/db/schema/connector-schema";
import { connectorToolRevisions } from "@/lib/db/schema/connector-tools";
import { workspaceMembers } from "@/lib/db/schema/workspace-members";
import { workspaces } from "@/lib/db/schema/workspaces";

import { recommendationTool } from "./recommendation-tool.fixture";
import {
  runSavedConnectorTool,
  saveConnectorToolRevision,
} from "./saved-tools";
import { verifyConnectorEditor } from "./tool-editor.fixture";

test("runs immutable owner-approved tools against the PostgreSQL fixture", async () => {
  // DATABASE_URL must be a disposable, migrated Cortex database.
  // CONNECTOR_TOOL_TEST_SOURCE_URL must be a disposable, seeded PostgreSQL fixture.
  // eslint-disable-next-line turbo/no-undeclared-env-vars -- This fixture runs directly through tsx.
  const sourceUrl = process.env.CONNECTOR_TOOL_TEST_SOURCE_URL;
  assert.ok(sourceUrl);
  assert.match(new URL(sourceUrl).pathname, /^\/connector_tool_test(?:_|$)/);
  assert.match(
    new URL(process.env.DATABASE_URL!).pathname,
    /^\/cortex_tool_test(?:_|$)/,
  );
  const source = new Client({ connectionString: sourceUrl });
  const reader = new URL(
    // eslint-disable-next-line turbo/no-undeclared-env-vars -- This fixture runs directly through tsx.
    process.env.CONNECTOR_TOOL_TEST_READER_URL || sourceUrl,
  );
  try {
    await source.connect();
    const identity = (name: string) => ({
      id: crypto.randomUUID(),
      name,
      email: `${crypto.randomUUID()}@example.com`,
    });
    const owner = identity("owner");
    const member = identity("member");
    const other = identity("other");
    await db.insert(user).values([owner, member, other]);
    const [workspace, otherWorkspace] = await db
      .insert(workspaces)
      .values(
        [owner, other].map(({ id }) => ({ name: id, slug: id, createdBy: id })),
      )
      .returning({ id: workspaces.id });
    await db.insert(workspaceMembers).values([
      {
        workspaceId: workspace!.id,
        userId: owner.id,
        role: "owner",
        isActive: true,
      },
      {
        workspaceId: workspace!.id,
        userId: member.id,
        role: "member",
        isActive: true,
      },
      {
        workspaceId: otherWorkspace!.id,
        userId: other.id,
        role: "owner",
        isActive: true,
      },
    ]);

    const [connection] = await db
      .insert(connections)
      .values({
        workspaceId: workspace!.id,
        name: "Test connector",
        type: "postgres",
        status: "connected",
        host: reader.hostname,
        port: Number(reader.port || 5432),
        database: decodeURIComponent(reader.pathname.slice(1)),
        username: decodeURIComponent(reader.username),
        passwordEncrypted: encryptSecret(decodeURIComponent(reader.password)),
      })
      .returning({ id: connections.id });

    const payloadTable = `tool_test_payload_${crypto.randomUUID().replaceAll("-", "")}`;
    const quotedPayloadTable = escapeIdentifier(payloadTable);
    await source.query(`CREATE TABLE ${quotedPayloadTable} (
      id integer PRIMARY KEY, payload text NOT NULL
    )`);
    await source.query(
      `INSERT INTO ${quotedPayloadTable} VALUES (1, repeat('x', 300000))`,
    );
    if (reader.username !== new URL(sourceUrl).username) {
      await source.query(
        `GRANT SELECT ON ${quotedPayloadTable} TO ${escapeIdentifier(decodeURIComponent(reader.username))}`,
      );
    }
    const { rows } = await source.query<{ name: string; oid: string }>(
      "SELECT relname AS name, oid::text FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'",
    );
    const discovered = await db
      .insert(connectorTables)
      .values(
        rows.map(({ name, oid }) => ({
          workspaceId: workspace!.id,
          connectionId: connection!.id,
          sourceEpoch: 1,
          sourceObjectId: oid,
          schemaName: "public",
          tableName: name,
          objectType: "table",
        })),
      )
      .returning();
    const tableIds = new Map(discovered.map((row) => [row.tableName, row.id]));
    const { definition, section } = recommendationTool(tableIds);
    const request = { userId: owner.id, connectionId: connection!.id };
    await verifyConnectorEditor(
      request,
      definition,
      member.id,
      process.argv.includes("--live-ai"),
    );
    const saved = await saveConnectorToolRevision({ ...request, definition });
    const args = { email: "semantic-context-fixture@example.com" };
    const invocation = { ...request, ...saved, arguments: args };
    const result = await runSavedConnectorTool(invocation);
    const [recommendations, clicks, orders, items] = result.sections;
    assert.equal(recommendations!.rowCount, 3);
    assert.equal(clicks!.rowCount, 1);
    assert.equal(orders!.rowCount, 10);
    assert.equal(new Set(orders!.rows.map(({ id }) => id)).size, 10);
    assert.equal(orders!.rows[0]?.status, "cancelled");
    assert.match(String(orders!.rows.at(-1)?.placed_at), /^2026-09-03T/);
    assert.equal(orders!.truncated, true);
    assert.equal(items!.rowCount, 13);
    assert.deepEqual(
      new Set(items!.rows.map(({ order_id }) => order_id)),
      new Set(orders!.rows.map(({ id }) => id)),
    );
    assert.ok(!JSON.stringify(result).includes(args.email));

    const clicked = recommendations!.rows.find(
      ({ id }) => id === clicks!.rows[0]?.recommendation_id,
    )!;
    const matching = items!.rows.filter(
      ({ product_id }) => product_id === clicked.product_id,
    );
    const purchaseTimes = matching.map(({ order_id }) =>
      Date.parse(
        String(orders!.rows.find(({ id }) => id === order_id)?.placed_at),
      ),
    );
    assert.ok(
      purchaseTimes.some((date) => date < Date.parse(String(clicked.shown_at))),
    );
    assert.ok(
      purchaseTimes.some(
        (date) => date > Date.parse(String(clicks!.rows[0]?.clicked_at)),
      ),
    );

    await assert.rejects(
      runSavedConnectorTool({ ...invocation, userId: member.id }),
      { code: "forbidden" },
    );
    await assert.rejects(
      runSavedConnectorTool({ ...invocation, userId: other.id }),
      { code: "unavailable" },
    );
    await assert.rejects(
      runSavedConnectorTool({
        ...invocation,
        arguments: { ...args, limit: 200 },
      }),
      { code: "invalid_arguments" },
    );

    const edited = structuredClone(definition);
    edited.sections[3]!.limit = 2;
    const revised = await saveConnectorToolRevision({
      ...request,
      toolId: saved.toolId,
      definition: edited,
    });
    assert.equal(
      (await runSavedConnectorTool({ ...invocation, ...revised })).sections[2]
        ?.rowCount,
      2,
    );
    assert.equal(
      (await runSavedConnectorTool(invocation)).sections[2]?.rowCount,
      10,
    );

    const oversized = await saveConnectorToolRevision({
      ...request,
      definition: {
        name: "Payload check",
        description: "Return a fixture payload.",
        inputs: [{ name: "id", type: "integer" }],
        sections: [
          {
            ...section("payload", payloadTable, ["payload"], 1),
            filters: [
              {
                column: "id",
                operator: "eq",
                value: { kind: "input", name: "id" },
              },
            ],
          },
        ],
      },
    });
    assert.deepEqual(
      await runSavedConnectorTool({
        ...request,
        ...oversized,
        arguments: { id: 1 },
      }),
      {
        sections: [{ name: "payload", rows: [], rowCount: 0, truncated: true }],
        truncated: true,
      },
    );

    await source.query(
      `ALTER TABLE ${quotedPayloadTable} RENAME COLUMN payload TO different_payload`,
    );
    await assert.rejects(
      runSavedConnectorTool({ ...request, ...oversized, arguments: { id: 1 } }),
      { code: "unavailable" },
    );
    await db
      .update(connectorTables)
      .set({ status: "needs-review" })
      .where(eq(connectorTables.id, tableIds.get("orders")!));
    await assert.rejects(runSavedConnectorTool(invocation), {
      code: "unavailable",
    });
    await db
      .delete(connections)
      .where(eq(connections.id, request.connectionId));
    const [retained] = await db
      .select({ id: connectorToolRevisions.id })
      .from(connectorToolRevisions)
      .where(eq(connectorToolRevisions.id, saved.revisionId));
    assert.equal(retained?.id, saved.revisionId);
    await assert.rejects(runSavedConnectorTool(invocation), {
      code: "unavailable",
    });
  } finally {
    await Promise.all([source.end(), db.$client.end()]);
  }
});

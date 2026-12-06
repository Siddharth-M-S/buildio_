import { and, eq, isNull } from "drizzle-orm";

import { buildTargetDescriptorHash } from "@/lib/connectors/schema-sync/identity";
import { db } from "@/lib/db";
import { connections } from "@/lib/db/schema/connections";
import {
  connectorToolRevisions,
  connectorTools,
} from "@/lib/db/schema/connector-tools";

import {
  ConnectorToolError,
  parseToolArguments,
  parseToolDefinition,
  type ToolDefinition,
} from "./contract";
import {
  readToolBindings,
  sameToolBindings,
  validateToolMappings,
} from "./postgres-bindings";
import { queryApprovedTool } from "./postgres-query";
import { withToolPostgres } from "./postgres-session";
import {
  definitionTableIds,
  requireToolOwner,
  resolveSource,
  type OwnerRequest,
} from "./tool-source";

type DraftRequest = OwnerRequest & { definition: unknown };
type TestArguments = { arguments: unknown };

function toolArguments(definition: ToolDefinition, value: unknown) {
  const parsed = parseToolArguments(definition, value);
  if (!parsed.success)
    throw new ConnectorToolError(
      "invalid_arguments",
      "The sample values do not match the tool's inputs.",
    );
  return parsed.data;
}

async function inspectDraft(
  request: DraftRequest,
  test?: TestArguments,
  signal = AbortSignal.timeout(8000),
) {
  const workspaceId = await requireToolOwner(request.userId);
  const definition = parseToolDefinition(request.definition);
  const args = test && toolArguments(definition, test.arguments);
  const { config, tables } = await resolveSource(
    workspaceId,
    request.connectionId,
    definitionTableIds(definition),
  );
  const inspected = await withToolPostgres(
    config,
    async (client) => {
      const bindings = await readToolBindings(client, tables, definition);
      validateToolMappings(definition, bindings);
      const result =
        args &&
        (await queryApprovedTool(client, definition, tables, bindings, args));
      return { bindings, result };
    },
    signal,
  );
  return { ...inspected, config, definition, workspaceId };
}

export function previewConnectorTool(request: DraftRequest & TestArguments) {
  return withToolDeadline(async (signal) => {
    const preview = await inspectDraft(request, request, signal);
    return preview.result!;
  });
}

export async function saveConnectorToolRevision(
  request: DraftRequest & { toolId?: string; test?: TestArguments },
) {
  const { connectionId, toolId, userId } = request;
  const { config, bindings, definition, workspaceId } = await withToolDeadline(
    (signal) => inspectDraft(request, request.test, signal),
  );

  return db.transaction(async (tx) => {
    const [connection] = await tx
      .select()
      .from(connections)
      .where(
        and(
          eq(connections.id, connectionId),
          eq(connections.workspaceId, workspaceId),
          isNull(connections.deletedAt),
        ),
      )
      .for("share");
    if (
      !connection ||
      connection.status !== "connected" ||
      connection.sourceEpoch !== config.sourceEpoch ||
      buildTargetDescriptorHash(connection) !== config.targetHash
    )
      throw new ConnectorToolError(
        "unavailable",
        "The PostgreSQL connector is unavailable.",
      );
    const [tool] =
      toolId !== undefined
        ? await tx
            .select({ id: connectorTools.id })
            .from(connectorTools)
            .where(
              and(
                eq(connectorTools.id, toolId),
                eq(connectorTools.connectionId, connectionId),
              ),
            )
        : await tx
            .insert(connectorTools)
            .values({ connectionId })
            .returning({ id: connectorTools.id });
    if (!tool)
      throw new ConnectorToolError(
        "unavailable",
        "The database tool is unavailable.",
      );
    const [revision] = await tx
      .insert(connectorToolRevisions)
      .values({
        toolId: tool.id,
        definition,
        bindings,
        targetHash: config.targetHash,
        createdBy: userId,
        testedAt: request.test ? new Date() : null,
      })
      .returning({ id: connectorToolRevisions.id });
    return { toolId: tool.id, revisionId: revision!.id };
  });
}

function withToolDeadline<T>(run: (signal: AbortSignal) => Promise<T>) {
  const deadline = new AbortController();
  const { signal } = deadline;
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      deadline.abort();
      reject(
        new ConnectorToolError("timed_out", "The database tool timed out."),
      );
    }, 8000);
  });
  return Promise.race([run(signal), timeout]).finally(() =>
    clearTimeout(timer),
  );
}

export function runSavedConnectorTool(
  request: OwnerRequest & { revisionId: string; arguments: unknown },
) {
  return withToolDeadline((signal) => runRevision(request, signal));
}

async function runRevision(
  request: OwnerRequest & {
    revisionId: string;
    arguments: unknown;
  },
  signal: AbortSignal,
) {
  const { connectionId, revisionId, userId } = request;
  const workspaceId = await requireToolOwner(userId);
  const [revision] = await db
    .select({
      definition: connectorToolRevisions.definition,
      bindings: connectorToolRevisions.bindings,
      targetHash: connectorToolRevisions.targetHash,
    })
    .from(connectorToolRevisions)
    .innerJoin(
      connectorTools,
      eq(connectorToolRevisions.toolId, connectorTools.id),
    )
    .innerJoin(connections, eq(connectorTools.connectionId, connections.id))
    .where(
      and(
        eq(connectorToolRevisions.id, revisionId),
        eq(connections.id, connectionId),
        eq(connections.workspaceId, workspaceId),
        isNull(connections.deletedAt),
      ),
    );
  if (!revision)
    throw new ConnectorToolError(
      "unavailable",
      "The tool revision is unavailable.",
    );
  const definition = parseToolDefinition(revision.definition);
  const args = toolArguments(definition, request.arguments);

  const { config, tables } = await resolveSource(
    workspaceId,
    connectionId,
    definitionTableIds(definition),
  );
  if (config.targetHash !== revision.targetHash) {
    throw new ConnectorToolError(
      "unavailable",
      "The connector target changed. Review and save a new tool revision.",
    );
  }
  return withToolPostgres(
    config,
    async (client) => {
      const bindings = await readToolBindings(client, tables, definition);
      if (!sameToolBindings(revision.bindings, bindings)) {
        throw new ConnectorToolError(
          "unavailable",
          "The approved schema changed. Review and save a new tool revision.",
        );
      }
      validateToolMappings(definition, bindings);
      return queryApprovedTool(client, definition, tables, bindings, args);
    },
    signal,
  );
}

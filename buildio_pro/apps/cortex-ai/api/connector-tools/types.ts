import type { ToolDefinition } from "@/lib/connectors/query/contract";
import type { ConnectorToolResult } from "@/lib/connectors/query/postgres-query";

export type ToolColumn = { name: string; type: string; canReturn: boolean };
export type ToolTable = {
  id: string;
  schema: string;
  name: string;
  columns: ToolColumn[];
};
export type ToolRelationship = {
  id: string;
  name: string;
  tableId: string;
  parentTableId: string;
  on: { column: string; parentColumn: string }[];
};

export type ToolSchema = {
  tables: ToolTable[];
  relationships: ToolRelationship[];
};
export type ToolSelection = { tableId: string; columns: string[] };
export type ToolDraftInput = {
  prompt: string;
  selection: ToolSelection[];
  relationshipIds: string[];
};
export type GeneratedToolDraft = {
  definition: ToolDefinition | null;
  unresolved: string[];
};
export type DraftTest = {
  definition: ToolDefinition;
  arguments: Record<string, unknown>;
};
export type DraftPreviewResponse = { result: ConnectorToolResult };
export type SaveToolResponse = { toolId: string; revisionId: string };
export type SavedTool = SaveToolResponse & {
  definition: ToolDefinition;
  testedAt: string | null;
};
export type ToolList = {
  tools: SavedTool[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
};

"use client";

import { Button } from "@workspace/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";

import { toolRequestError } from "@/api/connector-tools/api";
import { useConnectorTools } from "@/api/connector-tools/query";
import type { SavedTool } from "@/api/connector-tools/types";
import { useWorkspaces } from "@/api/workspaces/query";

import { ToolBuilderDialog } from "./tool-builder-dialog";

export function ConnectorToolsPanel({
  connectionId,
}: {
  connectionId: string;
}) {
  const workspaces = useWorkspaces();
  const role = workspaces.data?.workspaces.find(
    (item) => item.id === workspaces.data?.activeWorkspaceId,
  )?.role;
  if (role !== "owner") return null;
  return <OwnerTools key={connectionId} connectionId={connectionId} />;
}

function OwnerTools({ connectionId }: { connectionId: string }) {
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<{ saved?: SavedTool } | null>(null);
  const list = useConnectorTools(connectionId, page);

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Database tools</h2>
        <Button type="button" size="sm" onClick={() => setEditor({})}>
          <Plus /> Create tool
        </Button>
      </div>
      {list.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading tools…
        </p>
      ) : list.isError ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-destructive">
            {toolRequestError(list.error, "Unable to load database tools.")}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void list.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : list.data.tools.length === 0 ? (
        <p className="text-sm text-muted-foreground">No tools saved yet.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {list.data.tools.map((tool) => (
            <li
              key={tool.toolId}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium">{tool.definition.name}</p>
                <p className="break-words text-sm text-muted-foreground">
                  {tool.definition.description}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tool.testedAt ? "Tested" : "Needs a preview"}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEditor({ saved: tool })}
              >
                Edit revision
              </Button>
            </li>
          ))}
        </ul>
      )}
      {list.data && (page > 1 || page < list.data.pageCount) && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {list.data.pageCount}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page >= list.data.pageCount}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
      {editor && (
        <ToolBuilderDialog
          connectionId={connectionId}
          saved={editor.saved}
          onClose={() => {
            setEditor(null);
            setPage(1);
          }}
        />
      )}
    </section>
  );
}

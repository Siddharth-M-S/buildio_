"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { useState } from "react";
import { toast } from "sonner";

import { toolRequestError } from "@/api/connector-tools/api";
import {
  useConnectorToolEditor,
  useConnectorToolSchema,
} from "@/api/connector-tools/query";
import type { SavedTool } from "@/api/connector-tools/types";
import { toolDefinitionSchema } from "@/lib/connectors/query/contract";

import { ToolAiStart } from "./tool-ai-start";
import { ToolBuilderActions } from "./tool-builder-actions";
import { emptyToolDraft, ToolDefinitionForm } from "./tool-definition-form";
import { assembleSampleInput, ToolTestForm } from "./tool-test-form";

type Step = "start" | "ai" | "edit" | "test";

const descriptions: Record<Step, string> = {
  start: "Choose how to create your database tool.",
  ai: "Describe what you need and choose the schema to share.",
  edit: "Review the lookups, relationships, and returned fields.",
  test: "Run a read-only preview with sample input, then save the revision.",
};

export function ToolBuilderDialog({
  connectionId,
  saved,
  onClose,
}: {
  connectionId: string;
  saved?: SavedTool;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>(saved ? "edit" : "start");
  const [definition, setDefinition] = useState(
    saved?.definition ?? emptyToolDraft,
  );
  const [unresolved, setUnresolved] = useState<string[]>([]);
  const [samples, setSamples] = useState<Record<string, string>>({});
  const [validation, setValidation] = useState("");
  const schema = useConnectorToolSchema(connectionId);
  const { draft, preview, save } = useConnectorToolEditor(connectionId);
  const busy = draft.isPending || preview.isPending || save.isPending;

  const error =
    validation ||
    (draft.error &&
      toolRequestError(draft.error, "Unable to generate a draft.")) ||
    (preview.error &&
      toolRequestError(preview.error, "Unable to run the preview.")) ||
    (save.error && toolRequestError(save.error, "Unable to save the tool."));

  function beginTest() {
    const parsed = toolDefinitionSchema.safeParse(definition);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const path = issue?.path
        .join(".")
        .replaceAll(/\.(\d+)/g, (_, index) => ` ${Number(index) + 1}`);
      setValidation(
        path
          ? `${path} — ${issue?.message}`
          : (issue?.message ?? "Complete the tool mapping."),
      );
      return;
    }
    setDefinition(parsed.data);
    setValidation("");
    setStep("test");
  }

  function changeSample(name: string, value: string) {
    preview.reset();
    save.reset();
    setSamples((current) => ({ ...current, [name]: value }));
  }

  function runTest() {
    save.reset();
    preview.mutate({
      definition,
      arguments: assembleSampleInput(definition, samples),
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!busy}
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl"
      >
        <DialogHeader className="shrink-0 border-b p-5">
          <DialogTitle>
            {saved ? "Edit database tool" : "Create database tool"}
          </DialogTitle>
          <DialogDescription>{descriptions[step]}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto p-5">
          {schema.isPending ? (
            <p role="status" className="text-sm text-muted-foreground">
              Loading connector schema…
            </p>
          ) : schema.isError || !schema.data ? (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">
                {toolRequestError(
                  schema.error,
                  "Unable to load the connector schema.",
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void schema.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : schema.data.tables.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Refresh the connector schema first. Tools require a discovered
              PostgreSQL table with a supported primary key.
            </p>
          ) : (
            <>
              {step === "start" && (
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => setStep("ai")}>
                    Describe with AI
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("edit")}
                  >
                    Start manually
                  </Button>
                </div>
              )}
              {step === "ai" && (
                <ToolAiStart
                  schema={schema.data}
                  pending={draft.isPending}
                  onBack={() => {
                    draft.reset();
                    setStep("start");
                  }}
                  onDraft={(input) =>
                    draft.mutate(input, {
                      onSuccess: (response) => {
                        setDefinition(response.definition ?? emptyToolDraft());
                        setUnresolved(response.unresolved);
                        setStep("edit");
                      },
                    })
                  }
                />
              )}
              {step === "edit" && (
                <>
                  {unresolved.length > 0 && (
                    <aside className="rounded-md border p-3 text-sm">
                      <p className="font-medium">Review these mappings</p>
                      <ul className="ml-5 list-disc">
                        {unresolved.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>
                    </aside>
                  )}
                  <ToolDefinitionForm
                    schema={schema.data}
                    definition={definition}
                    onChange={(next) => {
                      setValidation("");
                      setDefinition(next);
                    }}
                  />
                </>
              )}
              {step === "test" && (
                <ToolTestForm
                  definition={definition}
                  samples={samples}
                  busy={busy}
                  onChange={changeSample}
                  result={preview.data}
                />
              )}
            </>
          )}
        </div>
        {error && (
          <p
            role="alert"
            className="shrink-0 border-t px-5 pt-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <ToolBuilderActions
          step={step}
          busy={busy}
          testing={preview.isPending}
          saving={save.isPending}
          canSave={!!preview.data && !!preview.variables}
          hasSchema={!!schema.data?.tables.length}
          onEdit={() => {
            preview.reset();
            save.reset();
            setStep("edit");
          }}
          onTest={runTest}
          onConfirm={() => {
            if (!preview.variables) return;
            save.mutate(
              { ...preview.variables, toolId: saved?.toolId },
              {
                onSuccess: () => {
                  toast.success("Tool revision saved");
                  onClose();
                },
              },
            );
          }}
          onSample={beginTest}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}

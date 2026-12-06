import { Button } from "@workspace/ui/components/button";
import { DialogFooter } from "@workspace/ui/components/dialog";

export function ToolBuilderActions({
  step,
  busy,
  testing,
  saving,
  canSave,
  hasSchema,
  onEdit,
  onTest,
  onConfirm,
  onSample,
  onClose,
}: {
  step: "start" | "ai" | "edit" | "test";
  busy: boolean;
  testing: boolean;
  saving: boolean;
  canSave: boolean;
  hasSchema: boolean;
  onEdit: () => void;
  onTest: () => void;
  onConfirm: () => void;
  onSample: () => void;
  onClose: () => void;
}) {
  return (
    <DialogFooter className="m-0 shrink-0 rounded-none px-5 py-3">
      {step === "test" ? (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onEdit}
          >
            Edit mapping
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onTest}
          >
            {testing ? "Testing…" : "Run preview"}
          </Button>
          <Button type="button" disabled={busy || !canSave} onClick={onConfirm}>
            {saving ? "Saving…" : "Save revision"}
          </Button>
        </>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          {step === "edit" && (
            <Button type="button" onClick={onSample} disabled={!hasSchema}>
              Set sample input
            </Button>
          )}
        </>
      )}
    </DialogFooter>
  );
}

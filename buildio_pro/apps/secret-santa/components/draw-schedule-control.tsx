"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { CardContent } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { useMutation } from "convex/react";
import { CalendarClock } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { toast } from "sonner";

function localInputValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function DrawScheduleControl({
  roomCode,
  userToken,
  schedule,
  error,
  isDrawing,
}: Readonly<{
  roomCode: string;
  userToken: string;
  schedule?: { scheduledAt: number; timeZone: string };
  error?: string;
  isDrawing: boolean;
}>) {
  const save = useMutation(api.secretSanta.scheduleDraw);
  const cancel = useMutation(api.secretSanta.cancelDrawSchedule);
  const [editor, setEditor] = useState<{ timeZone: string; value: string }>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const disabled = isDrawing || isSubmitting;

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || disabled) return;

    const date = new Date(editor.value);
    if (
      !Number.isFinite(date.getTime()) ||
      localInputValue(date) !== editor.value
    ) {
      toast.error("Choose a valid date and time in your time zone");
      return;
    }

    setIsSubmitting(true);
    try {
      await save({
        roomCode,
        userToken,
        scheduledAt: date.getTime(),
        timeZone: editor.timeZone,
      });
      setEditor(undefined);
      toast.success("Draw scheduled");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to schedule the draw"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCancel() {
    if (disabled) return;

    setIsSubmitting(true);
    try {
      await cancel({ roomCode, userToken });
      setEditor(undefined);
      toast.success("Draw schedule canceled");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to cancel the schedule"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <CardContent className="space-y-3 border-t border-primary/10 pt-4">
      {schedule && (
        <p className="text-muted-foreground text-sm">
          Running the draw now cancels the schedule.
        </p>
      )}
      {error && (
        <p className="text-destructive text-sm" role="status">
          {error}
        </p>
      )}
      {editor ? (
        <form className="space-y-2" onSubmit={handleSave}>
          <label className="block max-w-xs space-y-1">
            <span className="text-sm font-medium">
              Draw date and time ({editor.timeZone})
            </span>
            <Input
              type="datetime-local"
              value={editor.value}
              required
              onChange={(event) =>
                setEditor({ ...editor, value: event.target.value })
              }
              disabled={disabled}
            />
          </label>
          <p className="text-muted-foreground text-sm">
            Choose a future time before Christmas.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={disabled}>
              Save schedule
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => setEditor(undefined)}
            >
              Close
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={disabled}
            onClick={() =>
              setEditor({
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                value: schedule
                  ? localInputValue(new Date(schedule.scheduledAt))
                  : "",
              })
            }
          >
            <CalendarClock className="size-4" />
            {schedule ? "Change time" : "Schedule draw"}
          </Button>
          {schedule && (
            <Button
              variant="ghost"
              disabled={disabled}
              onClick={() => void handleCancel()}
            >
              Cancel schedule
            </Button>
          )}
        </div>
      )}
    </CardContent>
  );
}

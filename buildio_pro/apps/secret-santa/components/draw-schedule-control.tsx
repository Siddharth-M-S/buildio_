"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { Button } from "@workspace/ui/components/button";
import { CardContent } from "@workspace/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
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

  function closeEditor() {
    if (!disabled) setEditor(undefined);
  }

  return (
    <CardContent className="mt-auto space-y-3 border-t border-primary/10 px-0 pt-3">
      <FadePresence visible={Boolean(schedule)}>
        <p className="text-muted-foreground text-sm">
          Running the draw now cancels the schedule.
        </p>
      </FadePresence>
      <FadePresence visible={Boolean(error)}>
        <p className="text-destructive text-sm" role="status">
          {error}
        </p>
      </FadePresence>
      <div className="flex flex-wrap gap-2">
        <Dialog
          animated
          open={Boolean(editor)}
          onOpenChange={(open) => {
            if (open) {
              setEditor({
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                value: schedule
                  ? localInputValue(new Date(schedule.scheduledAt))
                  : "",
              });
            } else {
              closeEditor();
            }
          }}
        >
          <DialogTrigger
            render={<Button variant="outline" className="w-full" />}
            disabled={disabled}
          >
            <CalendarClock className="size-4" />
            {schedule ? "Change time" : "Schedule draw"}
          </DialogTrigger>
          <DialogContent>
            <form className="space-y-4" onSubmit={handleSave}>
              <DialogHeader>
                <DialogTitle>
                  {schedule ? "Change draw time" : "Schedule draw"}
                </DialogTitle>
                <DialogDescription>
                  Choose a future time before Christmas. Times use your time
                  zone ({editor?.timeZone}).
                </DialogDescription>
              </DialogHeader>
              <label className="block space-y-1">
                <span className="text-sm font-medium">Draw date and time</span>
                <Input
                  type="datetime-local"
                  value={editor?.value ?? ""}
                  required
                  autoFocus
                  onChange={(event) =>
                    setEditor((current) =>
                      current
                        ? { ...current, value: event.target.value }
                        : current,
                    )
                  }
                  disabled={disabled}
                />
              </label>
              <DialogFooter>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={disabled}
                  onClick={closeEditor}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={disabled}>
                  Save schedule
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <FadePresence visible={Boolean(schedule)}>
          <Button
            variant="ghost"
            disabled={disabled}
            onClick={() => void handleCancel()}
          >
            Cancel schedule
          </Button>
        </FadePresence>
      </div>
    </CardContent>
  );
}

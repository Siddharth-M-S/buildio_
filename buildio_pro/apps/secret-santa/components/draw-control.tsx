"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useMutation } from "convex/react";
import { Gift, RotateCcw, Sparkles } from "lucide-react";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { DrawBudgetControl } from "@/components/draw-budget-control";
import { DrawScheduleControl } from "@/components/draw-schedule-control";

export function DrawControl({
  status,
  pendingParticipants,
  drawSchedule,
  drawScheduleError,
  minBudget,
  maxBudget,
}: Readonly<{
  status: "lobby" | "drawn";
  pendingParticipants: number;
  drawSchedule?: { scheduledAt: number; timeZone: string };
  drawScheduleError?: string;
  minBudget?: number;
  maxBudget?: number;
}>) {
  const params = useParams();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();

  const runDraw = useMutation(api.secretSanta.runDraw);
  const resetDraw = useMutation(api.secretSanta.resetDraw);
  const [confirmAction, setConfirmAction] = useState<"redraw" | "reset" | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const drawHeading = useRef<HTMLDivElement>(null);
  const dialogOpener = useRef<HTMLButtonElement>(null);
  const dialogCancel = useRef<HTMLButtonElement>(null);

  const handleRunDraw = async (intent: "initial" | "redraw") => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await runDraw({
        roomCode: roomCode as string,
        userToken,
        intent,
      });
      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to run the draw"));
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetDraw = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await resetDraw({ roomCode: roomCode as string, userToken });
      toast.success("Draw reset. Back to the lobby 🎄");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to reset the draw"));
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-primary/40 bg-primary/5">
      <CardHeader>
        <CardTitle
          ref={drawHeading}
          tabIndex={-1}
          className="flex items-center gap-2 text-primary"
        >
          <Gift className="size-5" />
          Host corner
        </CardTitle>
        <CardDescription>
          {status === "drawn"
            ? pendingParticipants > 0
              ? `${pendingParticipants} new ${
                  pendingParticipants === 1 ? "participant" : "participants"
                } joined since the draw 🎲 redraw to match them in!`
              : "Snow is settled ⛄️ Redraw unlocks when someone new joins; Reset reshuffles instead."
            : "Everyone here? Time to shuffle the names! Everyone gets a secret recipient (never themselves 🤝)"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button
          onClick={(event) => {
            if (status === "lobby") {
              void handleRunDraw("initial");
              return;
            }
            dialogOpener.current = event.currentTarget;
            setConfirmAction("redraw");
          }}
          disabled={
            isSubmitting || (status === "drawn" && pendingParticipants === 0)
          }
          className="cursor-pointer"
        >
          <Sparkles className="size-4" />
          {status === "drawn" ? "Redraw" : "Run the draw"}
        </Button>
        {status === "drawn" && (
          <Button
            variant="outline"
            onClick={(event) => {
              dialogOpener.current = event.currentTarget;
              setConfirmAction("reset");
            }}
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            <RotateCcw className="size-4" />
            Reset
          </Button>
        )}
      </CardContent>
      <AlertDialog
        open={confirmAction !== null}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <AlertDialogContent
          initialFocus={dialogCancel}
          finalFocus={() => {
            const opener = dialogOpener.current;
            return opener?.isConnected && !opener.disabled
              ? opener
              : drawHeading.current;
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction === "redraw"
                ? "Redraw recipients?"
                : "Reset the draw?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === "redraw"
                ? "Redrawing replaces all assignments. Anyone who already bought a gift may get a different recipient."
                : "Resetting clears all assignments and returns everyone to the lobby."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={dialogCancel}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isSubmitting}
              onClick={() => {
                const action = confirmAction;
                setConfirmAction(null);
                if (action === "redraw") void handleRunDraw("redraw");
                if (action === "reset") void handleResetDraw();
              }}
            >
              {confirmAction === "redraw" ? "Redraw" : "Reset draw"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {status === "lobby" && (
        <DrawScheduleControl
          roomCode={roomCode as string}
          userToken={userToken}
          schedule={drawSchedule}
          error={drawScheduleError}
          isDrawing={isSubmitting}
        />
      )}
      <DrawBudgetControl minBudget={minBudget} maxBudget={maxBudget} />
    </Card>
  );
}

"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { Button } from "@workspace/ui/components/button";
import { DatePicker } from "@workspace/ui/components/date-picker";
import { useMutation } from "convex/react";
import { CalendarDays } from "lucide-react";
import { useCallback } from "react";

import { AutosaveStatus } from "@/components/autosave-status";
import { useAutosave } from "@/hooks/use-autosave";

export function ExchangeDetails({
  roomCode,
  userToken,
  exchangeDate,
  isHost,
}: Readonly<{
  roomCode: string;
  userToken: string;
  exchangeDate?: string;
  isHost: boolean;
}>) {
  const updateDate = useMutation(api.secretSanta.setExchangeDate);
  const persist = useCallback(
    (date: string) =>
      updateDate({ roomCode, userToken, exchangeDate: date || null }),
    [roomCode, updateDate, userToken],
  );
  const autosave = useAutosave(
    exchangeDate ?? "",
    persist,
    "Could not update the exchange date",
    isHost,
  );
  const date = autosave.draft;
  const selectedDate = date ? new Date(`${date}T00:00:00`) : undefined;

  return (
    <section className="min-w-0 flex flex-col gap-3 p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
        <CalendarDays className="size-4" /> Exchange date
      </h2>
      <p className="text-sm text-muted-foreground">
        {exchangeDate ? (
          <time dateTime={exchangeDate}>
            {new Intl.DateTimeFormat(undefined, {
              dateStyle: "medium",
              timeZone: "UTC",
            }).format(new Date(`${exchangeDate}T00:00:00.000Z`))}
          </time>
        ) : (
          "Not set"
        )}
      </p>
      {isHost && (
        <div className="flex flex-1 flex-col gap-2">
          <DatePicker
            value={selectedDate}
            onChange={(selected) =>
              autosave.update(
                selected
                  ? `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, "0")}-${String(selected.getDate()).padStart(2, "0")}`
                  : "",
              )
            }
            placeholder="Select exchange date"
          />
          <div className="mt-auto flex flex-wrap gap-2 border-t border-primary/10 pt-3">
            <div className="min-w-0 flex-1 basis-32">
              <AutosaveStatus
                {...autosave}
                onRetry={() => void autosave.save()}
              />
            </div>
            <FadePresence
              visible={Boolean(date)}
              className="min-w-0 flex-1 basis-32"
            >
              <Button
                type="button"
                variant="ghost"
                onClick={() => autosave.update("")}
                className="w-full"
              >
                Clear date
              </Button>
            </FadePresence>
          </div>
        </div>
      )}
    </section>
  );
}

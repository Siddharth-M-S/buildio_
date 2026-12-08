import { Card } from "@workspace/ui/components/card";
import { PiggyBank } from "lucide-react";
import type { ComponentProps } from "react";

import { DrawBudgetControl } from "@/components/draw-budget-control";
import { DrawControl } from "@/components/draw-control";
import { ExchangeDetails } from "@/components/exchange-details";

export function RoomControls({
  isHost,
  minBudget,
  maxBudget,
  roomCode,
  userToken,
  exchangeDate,
  ...drawProps
}: Readonly<
  ComponentProps<typeof DrawControl> &
    ComponentProps<typeof ExchangeDetails> & {
      minBudget?: number;
      maxBudget?: number;
    }
>) {
  return (
    <Card
      className={`grid gap-0 divide-y border-primary/20 bg-primary/5 py-0 md:divide-x md:divide-y-0 ${isHost ? "md:grid-cols-3" : "md:grid-cols-2"}`}
    >
      {isHost && <DrawControl {...drawProps} />}
      {isHost ? (
        <DrawBudgetControl minBudget={minBudget} maxBudget={maxBudget} />
      ) : (
        <section className="min-w-0 space-y-3 p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
            <PiggyBank className="size-4" /> Gift budget
          </h2>
          <p className="text-sm text-muted-foreground">
            {minBudget && maxBudget
              ? `${minBudget}–${maxBudget}`
              : maxBudget
                ? `Up to ${maxBudget}`
                : minBudget
                  ? `From ${minBudget}`
                  : "Not set"}
          </p>
        </section>
      )}
      <ExchangeDetails
        roomCode={roomCode}
        userToken={userToken}
        exchangeDate={exchangeDate}
        isHost={isHost}
      />
    </Card>
  );
}

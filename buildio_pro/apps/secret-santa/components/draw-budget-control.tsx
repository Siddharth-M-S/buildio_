"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Slider } from "@workspace/ui/components/slider";
import { useMutation } from "convex/react";
import { PiggyBank } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AutosaveStatus } from "@/components/autosave-status";
import { useAutosave } from "@/hooks/use-autosave";
import { MAX_BUDGET_VALUE } from "@/lib/utils";

export function DrawBudgetControl({
  minBudget,
  maxBudget,
}: Readonly<{ minBudget?: number; maxBudget?: number }>) {
  const params = useParams();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();
  const setBudget = useMutation(api.secretSanta.setBudget);
  const persist = useCallback(
    async ([minBudget, maxBudget]: [number, number]) => {
      if (
        ![minBudget, maxBudget].every(
          (value) =>
            Number.isFinite(value) && value >= 0 && value <= MAX_BUDGET_VALUE,
        ) ||
        minBudget > maxBudget
      ) {
        throw new Error("Choose a valid gift budget range");
      }
      await setBudget({
        roomCode: roomCode as string,
        userToken,
        minBudget,
        maxBudget,
      });
    },
    [roomCode, setBudget, userToken],
  );
  const autosave = useAutosave<[number, number]>(
    [minBudget ?? 0, maxBudget ?? 0],
    persist,
    "Failed to save the budget",
  );
  const [minValue, maxValue] = autosave.draft;
  const [sliderMax, setSliderMax] = useState(() =>
    Math.min(
      MAX_BUDGET_VALUE,
      Math.max(
        10_000,
        Math.ceil(Math.max(minBudget ?? 0, maxBudget ?? 0) / 10_000) * 10_000,
      ),
    ),
  );

  useEffect(() => {
    setSliderMax((current) =>
      Math.min(
        MAX_BUDGET_VALUE,
        Math.max(current, minBudget ?? 0, maxBudget ?? 0),
      ),
    );
  }, [minBudget, maxBudget]);

  return (
    <section className="min-w-0 flex flex-col gap-3 p-4">
      <h2
        id="gift-budget-heading"
        className="flex items-center gap-2 text-sm font-semibold text-primary"
      >
        <PiggyBank className="size-4" /> Gift budget
      </h2>
      <div className="flex flex-wrap gap-x-4 text-sm">
        <span>Minimum: {minValue.toLocaleString()}</span>
        <span>Maximum: {maxValue.toLocaleString()}</span>
      </div>
      <div className="space-y-2">
        <Slider
          aria-labelledby="gift-budget-heading"
          min={0}
          max={sliderMax}
          step={100}
          value={autosave.draft}
          onValueChange={(values) =>
            autosave.update(values as [number, number])
          }
        />
        <div
          className="flex justify-between text-xs text-muted-foreground"
          aria-hidden="true"
        >
          <span>0</span>
          <span>{sliderMax.toLocaleString()}</span>
        </div>
      </div>
      <div className="mt-auto border-t border-primary/10 pt-3">
        <AutosaveStatus {...autosave} onRetry={() => void autosave.save()} />
      </div>
    </section>
  );
}

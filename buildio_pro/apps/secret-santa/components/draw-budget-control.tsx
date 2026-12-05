"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { CardContent } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { useMutation } from "convex/react";
import { PiggyBank } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { MAX_BUDGET_VALUE } from "@/lib/utils";

export function DrawBudgetControl({
  minBudget,
  maxBudget,
}: Readonly<{ minBudget?: number; maxBudget?: number }>) {
  const params = useParams();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();
  const setBudget = useMutation(api.secretSanta.setBudget);
  const [minInput, setMinInput] = useState(
    minBudget === undefined ? "" : String(minBudget),
  );
  const [maxInput, setMaxInput] = useState(
    maxBudget === undefined ? "" : String(maxBudget),
  );

  useEffect(() => {
    setMinInput(minBudget === undefined ? "" : String(minBudget));
  }, [minBudget]);
  useEffect(() => {
    setMaxInput(maxBudget === undefined ? "" : String(maxBudget));
  }, [maxBudget]);

  const handleSaveBudget = async () => {
    // Empty inputs count as 0 so clearing still works; the server validates too.
    const minBudget = Number(minInput) || 0;
    const maxBudget = Number(maxInput) || 0;
    for (const value of [minBudget, maxBudget]) {
      if (value < 0 || !Number.isFinite(value)) {
        toast.error("Budget values can't be negative");
        return;
      }
      if (value > MAX_BUDGET_VALUE) {
        toast.error("Budget values are capped at 100,000,000");
        return;
      }
    }
    if (minBudget > maxBudget) {
      toast.error("Minimum budget can't be higher than the maximum");
      return;
    }
    try {
      await setBudget({ roomCode: roomCode as string, userToken, minBudget, maxBudget });
      toast.success("Gift budget saved 🎁");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save the budget"));
      console.error(error);
    }
  };

  return (
    <CardContent className="flex flex-wrap items-end gap-2 border-t border-primary/10 pt-4">
      <div className="w-28 space-y-1">
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          placeholder="Min"
          aria-label="Minimum gift budget"
          value={minInput}
          onChange={(event) => setMinInput(event.target.value)}
        />
      </div>
      <div className="w-28 space-y-1">
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          placeholder="Max"
          aria-label="Maximum gift budget"
          value={maxInput}
          onChange={(event) => setMaxInput(event.target.value)}
        />
      </div>
      <Button
        variant="outline"
        onClick={handleSaveBudget}
        className="cursor-pointer"
      >
        <PiggyBank className="size-4" />
        Save budget
      </Button>
    </CardContent>
  );
}

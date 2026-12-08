"use client";

import { CopyBtn } from "@workspace/game-ui/components/atoms/copy-btn";
import { ShareBtn } from "@workspace/game-ui/components/atoms/share-btn";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Badge } from "@workspace/ui/components/badge";
import { useQuery } from "convex/react";
import { Copy } from "lucide-react";
import { useParams } from "next/navigation";
import { type ReactNode, useRef } from "react";

import {
  SnowflakeIcon,
  type SnowflakeIconHandle,
} from "@/components/snowflake-icon";

export function RoomHeader({ children }: { children?: ReactNode }) {
  const params = useParams();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();
  const snowflakeRef = useRef<SnowflakeIconHandle>(null);

  const gameState = useQuery(
    api.secretSanta.getGameState,
    userToken ? { roomCode: roomCode as string, userToken } : "skip",
  );

  const minBudget = gameState?.min_budget;
  const maxBudget = gameState?.max_budget;

  const budgetLabel =
    minBudget && maxBudget
      ? `Gift budget: ${minBudget}–${maxBudget}`
      : maxBudget
        ? `Up to ${maxBudget}`
        : minBudget
          ? `From ${minBudget}`
          : null;

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div
          className="flex min-w-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary"
          onMouseEnter={() => snowflakeRef.current?.startAnimation()}
          onMouseLeave={() => snowflakeRef.current?.stopAnimation()}
        >
          <SnowflakeIcon
            ref={snowflakeRef}
            size={16}
            className="text-primary"
          />
          <span className="wrap-anywhere">{gameState?.room?.room_name}</span>
        </div>
        {budgetLabel ? (
          <Badge
            variant="secondary"
            className="p-1.5 text-secondary-foreground"
          >
            🎁 {budgetLabel}
          </Badge>
        ) : null}
        {gameState?.status === "drawn" && (
          <Badge
            variant="secondary"
            className="p-1.5 text-secondary-foreground"
          >
            🎉 Draw complete
          </Badge>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <CopyBtn
          text={roomCode as string}
          size="sm"
          variant="outline"
          className="h-9 cursor-pointer"
          tooltipText="Copy room code to share"
        >
          <Copy />
          Copy code
        </CopyBtn>
        <ShareBtn size="icon" variant="outline" aria-label="Copy share link" />
        {children}
      </div>
    </div>
  );
}

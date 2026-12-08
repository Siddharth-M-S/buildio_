"use client";

import usePresence from "@convex-dev/presence/react";
import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { AutoHeight } from "@workspace/ui/components/animate-ui/primitives/effects/auto-height";
import { Card, CardContent, CardTitle } from "@workspace/ui/components/card";
import { useMutation, useQuery } from "convex/react";
import { Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ParticipantCard } from "@/components/participant-card";
import { ParticipantWishlistDialog } from "@/components/participant-wishlist-dialog";

type WishlistParticipant = {
  user_id: Id<"santa_guests">;
  username: string;
};

export function Participants({
  roomCode,
  userToken,
}: Readonly<{ roomCode: string; userToken: string }>) {
  const { user } = useUserStore();

  const gameState = useQuery(api.secretSanta.getGameState, {
    roomCode,
    userToken,
  });
  const presence = usePresence(api.presence, `santa:${roomCode}`, userToken);
  const onlineUsers = presence
    ? new Set(
        presence.filter(({ online }) => online).map(({ userId }) => userId),
      )
    : undefined;

  const participants = gameState?.participants ?? [];
  const hostId = gameState?.room?.hostId;
  const isViewerHost = user?.success === true && hostId === user.id;

  const kickParticipant = useMutation(api.secretSanta.kickParticipant);
  const transferHost = useMutation(api.secretSanta.transferHost);
  const [transferring, setTransferring] = useState(false);
  const [wishlistParticipant, setWishlistParticipant] =
    useState<WishlistParticipant | null>(null);

  const handleTransfer = async (
    userId: Id<"santa_guests">,
    username: string,
  ) => {
    if (
      transferring ||
      !window.confirm(
        `Make ${username} the host? They’ll manage the draw, gift budget, and participants.`,
      )
    )
      return;

    setTransferring(true);
    try {
      await transferHost({
        roomCode,
        userToken,
        targetUserId: userId,
      });
      toast.success(`${username} is now the host`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to transfer the host role"));
    } finally {
      setTransferring(false);
    }
  };

  const handleKick = async (userId: Id<"santa_guests">, username: string) => {
    const isDrawn = gameState?.status === "drawn";
    const drawnWarning = isDrawn
      ? " The draw will be reset — everyone will need a new match."
      : "";
    if (!window.confirm(`Kick ${username}?${drawnWarning}`)) return;

    try {
      const result = await kickParticipant({
        roomCode,
        userToken,
        targetUserId: userId,
      });
      if (result.draw_reset) {
        toast.success(
          `${username} was kicked. The draw was reset — run it again 🎁`,
        );
      } else {
        toast.success(`${username} was kicked`);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to kick the participant"));
      console.error(error);
    }
  };

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-2 rounded-t-xl border-b bg-muted px-4 py-2">
        <CardTitle className="flex w-full items-center gap-2 text-sm text-primary">
          <Users className="size-4 shrink-0" />
          Around the tree
          <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
            {participants.length}
          </span>
        </CardTitle>
      </div>
      <CardContent className="px-4 py-0">
        <AutoHeight
          className="w-full"
          deps={[participants.length]}
          initial={false}
        >
          {participants.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">
              Nobody yet — share the room code! 👋
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {participants.map((participant) => {
                const isHost = participant.user_id === hostId;
                const canManage = isViewerHost && !isHost;
                return (
                  <ParticipantCard
                    key={participant.user_id}
                    name={participant.username}
                    emojiId={participant.user_id}
                    emoji={participant.emoji}
                    online={onlineUsers?.has(participant.user_id)}
                    isHost={isHost}
                    actionsDisabled={transferring}
                    onViewWishlist={
                      user?.success === true && participant.user_id !== user.id
                        ? () => setWishlistParticipant(participant)
                        : undefined
                    }
                    onTransferHost={
                      canManage
                        ? () =>
                            handleTransfer(
                              participant.user_id,
                              participant.username,
                            )
                        : undefined
                    }
                    onKick={
                      canManage && !participant.is_owner
                        ? () =>
                            handleKick(
                              participant.user_id,
                              participant.username,
                            )
                        : undefined
                    }
                  />
                );
              })}
            </ul>
          )}
        </AutoHeight>
      </CardContent>
      <ParticipantWishlistDialog
        roomCode={roomCode}
        participant={wishlistParticipant}
        onClose={() => setWishlistParticipant(null)}
      />
    </Card>
  );
}

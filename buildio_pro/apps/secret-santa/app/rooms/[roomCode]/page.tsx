"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { MyMatchCard } from "@/components/my-match-card";
import { PairingReveal } from "@/components/pairing-reveal";
import { Participants } from "@/components/participants";
import { RoomControls } from "@/components/room-controls";
import { RoomEntryStatus } from "@/components/room-entry-status";
import { RoomHeader } from "@/components/room-header";
import { SantaChat } from "@/components/santa-chat";
import { WishlistEditor } from "@/components/wishlist-editor";

type EntryState =
  | { status: "joining" | "joined" }
  | { status: "unavailable" | "failed"; message: string };

export default function RoomPage() {
  const { user, userToken } = useUserStore();
  const { roomCode } = useParams<{ roomCode: string }>();

  if (user === undefined) {
    return <RoomEntryStatus message="Checking your profile…" />;
  }

  if (!user?.success) {
    return (
      <RoomEntryStatus
        message="Your profile is unavailable. Return home to set up your profile again."
        exitHref="/"
      />
    );
  }

  return (
    <RoomSession
      key={JSON.stringify([roomCode, userToken])}
      roomCode={roomCode}
      userToken={userToken}
      userId={user.id}
    />
  );
}

function RoomSession({
  roomCode,
  userToken,
  userId,
}: {
  roomCode: string;
  userToken: string;
  userId: string;
}) {
  const [entry, setEntry] = useState<EntryState>({ status: "joining" });
  const [attempt, setAttempt] = useState(0);
  const joinRoom = useMutation(api.rooms.joinRoom);
  const initializeGame = useMutation(api.secretSanta.initializeGame);
  const gameState = useQuery(
    api.secretSanta.getGameState,
    entry.status === "joined" ? { roomCode, userToken } : "skip",
  );

  useEffect(() => {
    let active = true;

    async function enterRoom() {
      try {
        const result = await joinRoom({ app: "santa", roomCode, userToken });
        if (!active) return;
        if (!result.success) {
          setEntry({
            status:
              result.message === "Room not found" ? "unavailable" : "failed",
            message: result.message,
          });
          return;
        }

        // The mutation initializes the game for the host and is a no-op for guests.
        await initializeGame({ roomCode, userToken });
        if (active) setEntry({ status: "joined" });
      } catch {
        if (active) {
          setEntry({
            status: "failed",
            message: "Could not enter the room. Please try again.",
          });
        }
      }
    }

    void enterRoom();
    return () => {
      active = false;
    };
  }, [attempt, initializeGame, joinRoom, roomCode, userToken]);

  function retry() {
    setEntry({ status: "joining" });
    setAttempt((count) => count + 1);
  }

  if (entry.status === "unavailable" || entry.status === "failed") {
    return (
      <RoomEntryStatus
        message={entry.message}
        exitHref="/rooms"
        onRetry={entry.status === "failed" ? retry : undefined}
      />
    );
  }

  if (entry.status === "joining" || gameState === undefined) {
    return <RoomEntryStatus message="Joining the room…" exitHref="/rooms" />;
  }

  if (!gameState.success) {
    return <RoomEntryStatus message={gameState.message} exitHref="/rooms" />;
  }

  const isHost = gameState.room?.hostId === userId;
  const isDrawn = gameState.status === "drawn";
  const myRecipientUsername = gameState.my_recipient?.username;
  const assignmentId = gameState.reveal?.assignmentId;
  const schedule = gameState.drawSchedule;

  return (
    <div className="flex min-h-[calc(100vh-10rem)] w-full flex-col gap-4 p-2 md:p-8">
      <div className="grid flex-1 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <RoomHeader>
            {isDrawn && assignmentId && myRecipientUsername && (
              <SantaChat
                key={assignmentId}
                roomCode={roomCode}
                userToken={userToken}
                assignmentId={assignmentId}
                recipientName={myRecipientUsername}
              />
            )}
          </RoomHeader>
          {schedule && (
            <p className="text-sm text-muted-foreground" role="status">
              Draw scheduled for{" "}
              <time dateTime={new Date(schedule.scheduledAt).toISOString()}>
                {new Intl.DateTimeFormat(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: schedule.timeZone,
                }).format(schedule.scheduledAt)}{" "}
                ({schedule.timeZone.replaceAll("_", " ")})
              </time>
            </p>
          )}

          <RoomControls
            isHost={isHost}
            roomCode={roomCode}
            userToken={userToken}
            exchangeDate={gameState.room?.exchangeDate}
            status={gameState.status}
            pendingParticipants={gameState.pending_participants}
            minBudget={gameState.min_budget}
            maxBudget={gameState.max_budget}
            drawSchedule={schedule}
            drawScheduleError={gameState.drawScheduleError}
          />
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
            <MyMatchCard
              key={assignmentId ?? "lobby"}
              status={isDrawn ? "drawn" : "lobby"}
              myRecipientUsername={myRecipientUsername}
            />
            <WishlistEditor />
          </div>
        </div>

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-4">
          <Participants roomCode={roomCode} userToken={userToken} />
          {gameState.reveal && (
            <PairingReveal
              roomCode={roomCode}
              userToken={userToken}
              reveal={gameState.reveal}
              participants={gameState.participants}
            />
          )}
        </aside>
      </div>
    </div>
  );
}

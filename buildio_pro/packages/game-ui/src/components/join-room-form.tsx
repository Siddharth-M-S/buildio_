"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import React from "react";
import { toast } from "sonner";

import { useJoinRoom } from "../hooks/use-join-room";
import { useRoomConfig } from "../lib/room-config";
import { useUserStore } from "../lib/store/user.store";

export function JoinRoomForm() {
  const { app, basePath } = useRoomConfig();
  const { userToken } = useUserStore();
  const { joinRoom, isJoining } = useJoinRoom();
  const createRoomMutation = useMutation(api.rooms.createRoom);
  const router = useRouter();

  const [roomCode, setRoomCode] = React.useState("");
  const [roomNotFound, setRoomNotFound] = React.useState(false);
  const [creating, setCreating] = React.useState(false);

  const handleRoomCodeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (value && value.length > 100) {
      return;
    }
    setRoomCode(value);
    setRoomNotFound(false);
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await joinRoom(roomCode);
    setRoomNotFound(result === "not-found");
  };

  const handleCreateRoom = async () => {
    if (creating) {
      return;
    }
    if (!userToken) {
      toast.error("Please register first.");
      return;
    }

    setCreating(true);
    try {
      const result = await createRoomMutation({
        app,
        roomName: roomCode,
        userToken,
      });

      if (result.success) {
        toast.success(result.message);
        router.push(`/${basePath}/${result.roomCode}`);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Failed to create room. Please try again.");
      console.error(error);
    } finally {
      setCreating(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-2">
      <Label
        style={{ animationDelay: "0ms" }}
        className="font-semibold text-primary animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
        htmlFor="roomCode"
      >{`Room Code`}</Label>
      <Input
        id="roomCode"
        name="roomCode"
        placeholder="Enter room code"
        value={roomCode}
        onChange={handleRoomCodeChange}
        disabled={isJoining || creating}
        style={{ animationDelay: "100ms" }}
        className="animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
      />
      <Button
        type="submit"
        disabled={!userToken || isJoining}
        className="w-full cursor-pointer animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
        style={{ animationDelay: "200ms" }}
      >
        {isJoining ? "Joining..." : "Join"}
      </Button>
      {roomNotFound && (
        <Button
          type="button"
          onClick={handleCreateRoom}
          disabled={!userToken || isJoining || creating}
          className="w-full cursor-pointer animate-in slide-in-from-left-8 duration-500 ease-out"
        >
          {creating ? "Creating..." : "Create"}
        </Button>
      )}
    </form>
  );
}

"use client";

import { LogoutBtn } from "@workspace/game-ui/components/logout-btn";
import { ModeToggle } from "@workspace/game-ui/components/mode-toggle";
import { Navbar as SharedNavbar } from "@workspace/game-ui/components/navbar";
import { UserCard } from "@workspace/game-ui/components/user-card";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { Effect } from "@workspace/ui/components/animate-ui/primitives/effects/effect";
import { SplittingText } from "@workspace/ui/components/animate-ui/primitives/texts/splitting";
import { AppearanceDialog } from "@workspace/ui/components/appearance-dialog";
import {
  SnowfallPreference,
  SnowfallShortcut,
} from "@workspace/ui/components/snowfall";
import Link from "next/link";

import { snowfallOptions } from "@/lib/snowfall";

import { MusicControl } from "./music-control";

export function Navbar() {
  const { user, userToken } = useUserStore();
  const snowfallPreference = <SnowfallPreference {...snowfallOptions} />;

  return (
    <SharedNavbar
      className="flex w-full flex-wrap items-center justify-between gap-y-2 px-2 py-1 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1"
      right={
        <>
          {userToken && user?.success ? (
            <div className="max-sm:[&>button]:mr-0">
              <UserCard
                appearance={snowfallPreference}
                avatarVariant="primary"
              />
            </div>
          ) : (
            <AppearanceDialog>{snowfallPreference}</AppearanceDialog>
          )}
          <MusicControl />
          <SnowfallShortcut {...snowfallOptions} />
          <ModeToggle />
          <LogoutBtn />
        </>
      }
      brand={
        <Link href={"/"}>
          <div className="flex items-center gap-2.5">
            <Effect
              slide={{ direction: "up", offset: 8 }}
              fade
              delay={150}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="inline-flex"
            >
              <span className="text-xl">🎄</span>
            </Effect>
            <h1 className="text-primary text-xl font-bold">
              <SplittingText
                text="Secret Santa"
                type="words"
                initial={{ y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                stagger={0.15}
              />
            </h1>
          </div>
        </Link>
      }
    />
  );
}

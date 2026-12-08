"use client";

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

import { SignOut } from "@/components/sign-out";
import { snowfallOptions } from "@/lib/snowfall";

import { MusicControl } from "./music-control";

export function Navbar() {
  const { user, userToken } = useUserStore();
  const snowfallPreference = <SnowfallPreference {...snowfallOptions} />;

  return (
    <SharedNavbar
      className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-2 py-1 [&>div]:min-h-11 [&>div]:w-full [&>div]:min-w-0 md:[&>div]:w-auto"
      right={
        <>
          {userToken && user?.success ? (
            <div className="min-w-0 [&>button]:mr-0">
              <UserCard
                appearance={snowfallPreference}
                avatarVariant="primary"
              />
            </div>
          ) : (
            <AppearanceDialog>{snowfallPreference}</AppearanceDialog>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2.5">
            <MusicControl />
            <SnowfallShortcut {...snowfallOptions} />
            <ModeToggle />
            <SignOut />
          </div>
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

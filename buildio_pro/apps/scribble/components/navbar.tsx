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
import { Pencil } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { snowfallOptions } from "@/lib/snowfall";

export function Navbar({
  roomDetails,
  roomActions,
}: {
  roomDetails?: ReactNode;
  roomActions?: ReactNode;
} = {}) {
  const { user, userToken } = useUserStore();
  const snowfallPreference = <SnowfallPreference {...snowfallOptions} />;
  const profile =
    userToken && user?.success ? (
      <UserCard roomNoun="Scribble room" appearance={snowfallPreference} />
    ) : (
      <AppearanceDialog>{snowfallPreference}</AppearanceDialog>
    );

  if (roomDetails) {
    return (
      <nav
        aria-label="Room navigation"
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-md text-sm font-bold"
          >
            <Pencil className="size-4 text-teal-700 dark:text-teal-300" />
            Scribble
          </Link>
          {roomDetails}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {roomActions}
          <div className="flex max-w-full items-center gap-1.5 border-l pl-2 [&>[data-slot=dialog-trigger]]:mr-0 [&_[data-slot=profile-name]]:max-w-28">
            {profile}
            <ModeToggle />
            <LogoutBtn />
          </div>
        </div>
      </nav>
    );
  }

  return (
    <SharedNavbar
      className="mb-3 flex w-full flex-wrap items-center justify-between gap-y-2 px-1 pb-1 md:mb-6 md:px-2"
      right={
        <>
          {profile}
          <SnowfallShortcut {...snowfallOptions} />
          <ModeToggle />
          <LogoutBtn />
        </>
      }
      brand={
        <Link href={"/"}>
          <div className="flex items-center gap-2">
            <Effect
              slide={{ direction: "up", offset: 8 }}
              fade
              delay={150}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="inline-flex"
            >
              <Pencil className="text-primary size-4" />
            </Effect>
            <h1 className="text-primary text-base font-bold">
              <SplittingText
                text="Scribble"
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

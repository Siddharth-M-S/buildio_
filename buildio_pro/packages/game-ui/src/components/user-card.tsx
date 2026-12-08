"use client";

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { ThemePreference } from "@workspace/ui/components/theme-toggle";
import { cn } from "@workspace/ui/lib/utils";
import { useRef, useState, type ReactNode } from "react";

import { useUserStore } from "../lib/store/user.store";
import { useClickEffect } from "./click-effect-provider";
import { DisplayNameForm } from "./display-name-form";
import {
  ClickEffectPreference,
  ProfileEmojiPreference,
  RolePreference,
} from "./profile-preferences";

const SECTIONS = ["Profile", "Appearance", "Click Effects"] as const;

export function UserCard({
  roomNoun = "room",
  showRole = false,
  appearance,
  avatarVariant = "default",
}: Readonly<{
  /** Where the profile emoji shows up, e.g. "poker room". */
  roomNoun?: string;
  /** Show the shared occupational role picker. */
  showRole?: boolean;
  appearance?: ReactNode;
  avatarVariant?: "default" | "primary";
}>) {
  const { userToken, user } = useUserStore();
  const { enabled: clickEffectsAvailable } = useClickEffect();
  const [section, setSection] = useState<(typeof SECTIONS)[number]>("Profile");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  if (!userToken || !user?.success) return null;

  const sections = clickEffectsAvailable ? SECTIONS : SECTIONS.slice(0, 2);
  const activeSection = sections.includes(section) ? section : "Profile";
  const primaryAvatar = avatarVariant === "primary";

  return (
    <Dialog onOpenChange={(open) => open && setSection("Profile")}>
      <DialogTrigger
        ref={triggerRef}
        className={cn(
          "mr-5 flex min-w-0 cursor-pointer flex-row items-center gap-2 rounded-full border border-border transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-popup-open:bg-accent",
          primaryAvatar ? "pe-2.5" : "px-2.5 py-1",
        )}
        aria-label="Profile settings"
      >
        <Avatar
          className="text-primary"
          size={primaryAvatar ? "lg" : "default"}
        >
          <AvatarFallback
            className={cn(
              primaryAvatar && "bg-primary font-bold text-primary-foreground",
              user.emoji && "text-xl",
            )}
          >
            {user.emoji ?? user.username.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span
          data-slot="profile-name"
          className="text-primary max-w-24 truncate font-bold animate-in fade-in duration-1000 ease-out sm:max-w-40"
        >
          {user.username}
        </span>
      </DialogTrigger>
      <DialogContent
        finalFocus={triggerRef}
        className="flex h-[min(38rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
        showCloseButton={false}
      >
        <DialogHeader className="shrink-0 border-b p-4 text-left sm:px-6">
          <DialogTitle>Profile settings</DialogTitle>
          <DialogDescription>
            Manage your guest profile and preferences.
          </DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav
            aria-label="Profile settings sections"
            className="flex shrink-0 gap-1 overflow-x-auto border-b p-2 sm:w-40 sm:flex-col sm:border-r sm:border-b-0 sm:p-3"
          >
            {sections.map((name) => (
              <Button
                key={name}
                type="button"
                size="sm"
                variant={activeSection === name ? "secondary" : "ghost"}
                aria-pressed={activeSection === name}
                className="shrink-0 sm:justify-start"
                onClick={() => {
                  if (activeSection === name) return;
                  setSection(name);
                  panelRef.current?.scrollTo({ top: 0 });
                }}
              >
                {name}
              </Button>
            ))}
          </nav>
          <div
            ref={panelRef}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 sm:p-6"
          >
            <section hidden={activeSection !== "Profile"}>
              <div className="grid gap-6">
                <DisplayNameForm username={user.username} token={userToken} />
                <ProfileEmojiPreference
                  emoji={user.emoji}
                  roomNoun={roomNoun}
                  token={userToken}
                />
                {showRole && (
                  <RolePreference role={user.role} token={userToken} />
                )}
              </div>
            </section>
            {activeSection === "Appearance" && (
              <section className="grid gap-6" aria-label="Appearance">
                <ThemePreference />
                {appearance}
              </section>
            )}
            {activeSection === "Click Effects" && <ClickEffectPreference />}
          </div>
        </div>
        <DialogFooter
          className="shrink-0 border-t p-4 sm:px-6"
          showCloseButton
        />
      </DialogContent>
    </Dialog>
  );
}

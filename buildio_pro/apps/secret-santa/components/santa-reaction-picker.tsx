"use client";

import { santaChatReactions } from "@workspace/games-convex-backend/convex/lib/santaChatReaction";
import { Button } from "@workspace/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { SmilePlus } from "lucide-react";
import { useState } from "react";

export type ChatReaction = (typeof santaChatReactions)[number];

export const reactionLabels: Record<ChatReaction, string> = {
  "👍": "Thumbs up",
  "❤️": "Heart",
  "👀": "Eyes",
  "🎁": "Gift",
  "😂": "Tears of joy",
  "😊": "Smiling face",
  "😍": "Heart eyes",
  "😮": "Surprised face",
  "🙌": "Raised hands",
  "👏": "Clapping hands",
  "🙏": "Folded hands",
  "🤔": "Thinking face",
  "🎉": "Party popper",
  "✨": "Sparkles",
  "🎄": "Christmas tree",
  "🎅": "Santa Claus",
};

export function SantaReactionPicker({
  currentReaction,
  pending,
  onSelect,
}: {
  currentReaction?: ChatReaction;
  pending: boolean;
  onSelect: (reaction: ChatReaction | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerLabel = currentReaction
    ? `Change reaction (${reactionLabels[currentReaction]})`
    : "Add reaction";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant={currentReaction ? "outline" : "ghost"}
                  size="icon-sm"
                  aria-label={triggerLabel}
                />
              }
            />
          }
        >
          {currentReaction ? (
            <span aria-hidden="true">{currentReaction}</span>
          ) : (
            <SmilePlus aria-hidden="true" />
          )}
        </TooltipTrigger>
        <TooltipContent>{triggerLabel}</TooltipContent>
      </Tooltip>
      <PopoverContent
        align="start"
        side="top"
        aria-label="Choose a reaction"
        className="grid w-fit grid-cols-4 gap-1 p-2"
      >
        {santaChatReactions.map((reaction) => {
          const selected = currentReaction === reaction;
          const label = reactionLabels[reaction];
          return (
            <Tooltip key={reaction}>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant={selected ? "secondary" : "ghost"}
                    size="icon-lg"
                    className="text-lg"
                    aria-label={label}
                    aria-pressed={selected}
                    aria-disabled={pending}
                    onClick={() => {
                      if (pending) return;
                      setOpen(false);
                      onSelect(selected ? null : reaction);
                    }}
                  />
                }
              >
                <span aria-hidden="true">{reaction}</span>
              </TooltipTrigger>
              <TooltipContent>
                {selected ? `Remove ${label} reaction` : label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { CircleHelp } from "lucide-react";

const turns = [
  {
    speaker: "You",
    text: "Draft an electrical RFQ for control panel assemblies at Pune and Chennai.",
  },
  { speaker: "App", text: "When are quotes due?" },
  {
    speaker: "You",
    text: "January 15, 2027. Ask suppliers to include lead times.",
  },
  {
    speaker: "App",
    text: "Set the quote deadline and supplier instructions. Your RFQ is ready to review.",
  },
  { speaker: "You", text: "Remove Chennai and mark it urgent." },
  { speaker: "App", text: "Removed Chennai and marked the RFQ urgent." },
];

export function RfqDraftVoiceHelp() {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="How to draft an RFQ with voice"
            className="size-9 shrink-0 text-muted-foreground"
          />
        }
      >
        <CircleHelp aria-hidden="true" className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="max-h-[min(34rem,var(--available-height))] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto p-4"
      >
        <PopoverTitle className="text-sm font-semibold">
          Draft an RFQ by voice
        </PopoverTitle>
        <p className="mt-1 text-xs text-muted-foreground">
          Say everything at once, or build the draft over a few turns.
        </p>

        <section className="mt-4 rounded-lg border bg-muted/30 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            One shot
          </h3>
          <blockquote className="mt-2 text-sm leading-relaxed">
            “Create an RFQ titled Control Panel Assemblies. Category Electrical,
            plants Pune and Chennai, quotes due January 15, 2027. Mark it urgent
            and ask suppliers to include lead times.”
          </blockquote>
          <p className="mt-2 text-xs font-medium text-primary">
            Filled six fields. Your RFQ is ready to review.
          </p>
        </section>

        <section className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Multi-shot
          </h3>
          <ol className="mt-2 space-y-2">
            {turns.map(({ speaker, text }, index) => (
              <li
                key={`${speaker}-${index}`}
                className={`rounded-lg px-3 py-2 text-sm leading-relaxed ${
                  speaker === "You"
                    ? "ml-5 bg-primary/10"
                    : "mr-5 border bg-background"
                }`}
              >
                <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {speaker}
                </span>
                “{text}”
              </li>
            ))}
          </ol>
        </section>
      </PopoverContent>
    </Popover>
  );
}

"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { CircleHelp } from "lucide-react";

const turns = [
  {
    speaker: "You",
    text: "Draft an electrical RFQ for control panel assemblies at Pune and Chennai.",
  },
  { speaker: "AI", text: "When are quotes due?" },
  {
    speaker: "You",
    text: "January 15, 2027. Ask suppliers to include lead times.",
  },
  {
    speaker: "AI",
    text: "Set the quote deadline and supplier instructions. Your RFQ is ready to review.",
  },
  { speaker: "You", text: "Remove Chennai and mark it urgent." },
  { speaker: "AI", text: "Removed Chennai and marked the RFQ urgent." },
];

export function RfqDraftVoiceHelp() {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        closeDelay={120}
        className="flex min-h-9 w-fit items-center gap-2 rounded-md px-2 text-sm text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted data-popup-open:text-foreground max-sm:min-h-11"
      >
        <CircleHelp aria-hidden="true" className="size-4" />
        <span>Examples</span>
      </PopoverTrigger>
      <PopoverContent
        aria-label="RFQ voice examples"
        side="left"
        align="start"
        sideOffset={2}
        className="w-[min(24rem,calc(100vw-2rem))] max-h-[min(24rem,calc(100dvh-2rem))] overflow-y-auto p-3"
      >
        <h3 className="text-sm font-semibold">Draft an RFQ by voice</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Say everything at once, or build the draft over a few turns.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Ctrl+Enter or ⌘+Enter stops recording or applies the request. Esc
          closes these examples, then closes the voice panel.
        </p>

        <section className="mt-3 rounded-lg border bg-muted/30 p-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            One shot
          </h4>
          <blockquote className="mt-2 text-sm leading-relaxed">
            “Create an RFQ titled Control Panel Assemblies. Category Electrical,
            plants Pune and Chennai, quotes due January 15, 2027. Mark it urgent
            and ask suppliers to include lead times.”
          </blockquote>
          <p className="mt-2 text-xs font-medium text-primary">
            Filled six fields. Your RFQ is ready to review.
          </p>
        </section>

        <section className="mt-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Multi-shot
          </h4>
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

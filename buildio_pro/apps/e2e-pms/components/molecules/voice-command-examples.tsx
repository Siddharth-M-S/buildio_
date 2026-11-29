"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { Lightbulb } from "lucide-react";

import { exampleRfqCommand } from "@/lib/rfq-command";

const examples = [
  "Go to the Dashboard",
  "Open Suppliers",
  "Show me Contracts",
  "Show me closed RFQs",
  "Show RFQs for Pune",
  exampleRfqCommand,
];

export function VoiceCommandExamples() {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Try saying…"
            className="max-sm:size-11 max-sm:px-0"
          />
        }
      >
        <Lightbulb aria-hidden="true" className="sm:hidden" />
        <span className="hidden sm:inline">Try saying…</span>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Example voice commands"
        className="w-72 max-w-[calc(100vw-2rem)] p-3"
      >
        <h2 className="mb-2 text-sm font-medium">Try saying…</h2>
        <ul className="grid gap-1 text-sm text-muted-foreground">
          {examples.map((example) => (
            <li key={example}>“{example}”</li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

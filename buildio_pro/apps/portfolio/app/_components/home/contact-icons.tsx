"use client";


import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { cn } from "@workspace/ui/lib/utils";
import { Check } from "lucide-react";
import React from "react";
import { toast } from "sonner";
import { useCopyToClipboard } from "usehooks-ts";

import contactData from "@/app/_components/home/data/contact";


export default function ContactIcons({
  className,
}: Readonly<{ className?: string }>) {
  const [, copy] = useCopyToClipboard();
  const [copiedContact, setCopiedContact] = React.useState<string | null>(null);
  const copiedTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = React.useRef(true);

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    };
  }, []);

  async function handleCopy(text: string) {
    const copied = await copy(text);
    if (!mounted.current) return;
    if (!copied) {
      toast.error("Could not copy to your clipboard");
      return;
    }

    setCopiedContact(text);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => {
      setCopiedContact(null);
      copiedTimer.current = null;
    }, 1400);
    toast(`Copied to your clipboard: ${text}`);
  }

  return (
    <div className="flex items-center justify-center gap-4">
      {contactData.map((item) => {
        return (
          <Tooltip key={item.contact_type}>
            <TooltipTrigger
              render={
                <button
                  className={cn(
                    "cursor-pointer rounded-full shadow dark:shadow-2xl p-2 bg-card hover:bg-primary/10 hover:shadow-lg",
                    className,
                  )}
                  onClick={() => handleCopy(item.contact_value)}
                  aria-label={item.contact_value}
                >
                  {copiedContact === item.contact_value ? (
                    <Check
                      aria-hidden="true"
                      className="size-5 text-primary motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-150"
                    />
                  ) : (
                    <item.contact_icon aria-hidden="true" className="size-5" />
                  )}
                </button>
              }
            />
            <TooltipContent>{item.contact_value}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

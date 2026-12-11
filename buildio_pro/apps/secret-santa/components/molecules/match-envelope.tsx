import { Button } from "@workspace/ui/components/button";
import { Eye, EyeOff } from "lucide-react";

import { EnvelopeIllustration } from "@/components/atoms/festive-art";

export function MatchEnvelope({
  open,
  celebrating,
  recipientName,
  disabled,
  recipientId,
  onToggle,
  onAnimationEnd,
}: Readonly<{
  open: boolean;
  celebrating: boolean;
  recipientName?: string;
  disabled: boolean;
  recipientId: string;
  onToggle: () => void;
  onAnimationEnd: () => void;
}>) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="santa-envelope-trigger flex-col"
      aria-label={
        disabled
          ? "Your match is not ready yet"
          : open
            ? `Hide your match: ${recipientName}`
            : "Reveal your match"
      }
      aria-expanded={open}
      aria-controls={recipientId}
      disabled={disabled}
      onClick={onToggle}
    >
      <span aria-hidden="true" className="santa-envelope-decorative-stars">
        <span>✦</span>
        <span>✧</span>
        <span>✦</span>
        <span>✧</span>
        <span>✦</span>
        <span>✧</span>
      </span>
      <span
        aria-hidden="true"
        className={`santa-match-envelope ${open ? "is-open" : ""} ${celebrating ? "is-celebrating" : ""}`}
        onAnimationEnd={(event) => {
          if (
            event.target === event.currentTarget &&
            event.animationName === "santa-envelope-open"
          ) {
            onAnimationEnd();
          }
        }}
      >
        <span id={recipientId} className="santa-envelope-letter">
          {open ? recipientName : null}
        </span>
        <EnvelopeIllustration className="santa-envelope-art" />
        <span className="santa-envelope-stars">
          <span>✦</span>
          <span>✧</span>
          <span>✦</span>
        </span>
      </span>
      {!disabled && (
        <span className="relative z-10 inline-flex items-center gap-2 pb-2 text-sm font-semibold text-primary">
          {open ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {open ? "Hide match" : "Reveal match"}
        </span>
      )}
    </Button>
  );
}

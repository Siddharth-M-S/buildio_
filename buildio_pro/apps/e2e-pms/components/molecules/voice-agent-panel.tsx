import { AutoHeight } from "@workspace/ui/components/animate-ui/primitives/effects/auto-height";
import { Button } from "@workspace/ui/components/button";
import { BarVisualizer } from "@workspace/ui/components/elevenlabs/bar-visualizer";
import { Mic, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { VoiceCommandExamples } from "@/components/molecules/voice-command-examples";

export function VoiceAgentPanel({
  children,
  modeControl,
  action,
  wide,
  mediaStream,
  onRetry,
  onStart,
  idleMessage,
  title = "Voice agent",
}: {
  children: ReactNode;
  modeControl: ReactNode;
  action: ReactNode;
  wide: boolean;
  mediaStream: MediaStream | null;
  onRetry?: () => void;
  onStart?: () => void;
  idleMessage?: string;
  title?: string;
}) {
  return (
    <AutoHeight
      initial={false}
      className={`max-w-full shrink-0 rounded-2xl border bg-popover text-popover-foreground ${wide ? "w-[34rem]" : "w-80"}`}
    >
      <h2 className="flex items-center gap-2 rounded-t-2xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
        <Sparkles aria-hidden="true" className="size-4" />
        {title}
      </h2>
      <div className="grid gap-3 p-3">
        {modeControl}
        {idleMessage && (
          <>
            <VoiceCommandExamples inline />
            <p className="text-center text-sm text-muted-foreground">
              {idleMessage}
            </p>
          </>
        )}
        {children}
        {mediaStream && (
          <BarVisualizer
            aria-hidden="true"
            mediaStream={mediaStream}
            state="listening"
            barCount={11}
            minHeight={10}
            centerAlign
            className="h-12 bg-muted/60 px-3 py-2 [&>div]:bg-primary/60 motion-reduce:[&>div]:transition-none"
          />
        )}
        {onRetry ? (
          <Button
            type="button"
            size="sm"
            aria-keyshortcuts="Alt+Shift+R"
            title="Try again (Alt+Shift+R)"
            onClick={onRetry}
            className="justify-self-center"
          >
            Try again <Mic aria-hidden="true" />
          </Button>
        ) : idleMessage ? (
          <Button
            type="button"
            aria-label="Start voice command now"
            title="Start voice command now"
            disabled={!onStart}
            onClick={onStart}
            size="icon-lg"
            className="size-12 justify-self-center rounded-full"
          >
            <Mic aria-hidden="true" className="size-5" />
          </Button>
        ) : (
          action && <div className="justify-self-center">{action}</div>
        )}
      </div>
    </AutoHeight>
  );
}

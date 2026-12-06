"use client";

import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { Button } from "@workspace/ui/components/button";
import {
  HoverCard,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card";
import { Sparkles, X } from "lucide-react";
import {
  type PointerEvent,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from "react";

import { VoiceTranscriptHelp } from "@/components/molecules/voice-transcript-help";
import type { TranscriptMode } from "@/components/molecules/voice-transcript-mode";

type Corner = `${"top" | "bottom"}-${"left" | "right"}`;

const iconTransition =
  "motion-safe:transition-[opacity,rotate,scale] motion-safe:duration-200 motion-safe:ease-out";

export function VoiceCornerLauncher({
  children,
  launcherRef,
  open,
  recording,
  mode,
  showHeader,
  draft = false,
  disabled,
  onToggle,
}: {
  children: ReactNode;
  launcherRef: Ref<HTMLButtonElement>;
  open: boolean;
  recording: boolean;
  mode: TranscriptMode;
  showHeader: boolean;
  draft?: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const [corner, setCorner] = useState<Corner>("bottom-right");
  const [helpOpen, setHelpOpen] = useState(false);
  const [offset, setOffset] = useState<{ x: number; y: number }>();
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    bounds: DOMRect;
  } | null>(null);
  const dragged = useRef(false);
  const top = corner.startsWith("top");
  const left = corner.endsWith("left");

  function beginDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      bounds: event.currentTarget.getBoundingClientRect(),
    };
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const start = pointer.current;
    if (start?.id !== event.pointerId) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (!dragged.current && Math.hypot(x, y) < 6) return;
    dragged.current = true;
    const { clientWidth, clientHeight } = document.documentElement;
    const { left, right, top, bottom } = start.bounds;
    setOffset({
      x: Math.min(Math.max(x, -left), clientWidth - right),
      y: Math.min(Math.max(y, -top), clientHeight - bottom),
    });
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const start = pointer.current;
    if (start?.id !== event.pointerId) return;
    pointer.current = null;
    setOffset(undefined);
    if (event.type !== "pointerup" || !dragged.current) return;
    const { clientWidth, clientHeight } = document.documentElement;
    const { left, top, width, height } = start.bounds;
    const x = left + width / 2 + event.clientX - start.x;
    const y = top + height / 2 + event.clientY - start.y;
    const side = x < clientWidth / 2 ? "left" : "right";
    setCorner(y < clientHeight / 2 ? `top-${side}` : `bottom-${side}`);
  }

  return (
    <section
      aria-label={
        draft ? "Floating RFQ voice controls" : "Floating voice commands"
      }
      className={`fixed z-40 ${top ? "top-4" : "bottom-4"} ${left ? "left-4" : "right-4"}`}
    >
      <HoverCard
        openDelay={200}
        open={helpOpen && !open}
        onOpenChange={(nextOpen) =>
          setHelpOpen(nextOpen && !open && !pointer.current)
        }
      >
        <HoverCardTrigger asChild>
          <Button
            ref={launcherRef}
            type="button"
            size="icon"
            disabled={disabled}
            aria-label={
              open
                ? "Close floating voice controls"
                : draft
                  ? "Fill RFQ draft by voice"
                  : "Open floating voice controls"
            }
            aria-expanded={open}
            aria-controls={open ? "floating-voice-panel" : undefined}
            aria-keyshortcuts={
              open ? "Escape" : showHeader ? undefined : "Alt+Shift+V"
            }
            title={
              open
                ? "Close voice controls (Esc)"
                : draft
                  ? "Fill RFQ draft by voice · Drag to move"
                  : "AI voice commands · Drag to move"
            }
            data-recording={recording}
            className="pms-voice-trigger pms-voice-launcher relative z-10 size-14 touch-none cursor-grab select-none rounded-2xl shadow-lg transition-colors active:cursor-grabbing"
            style={
              offset ? { translate: `${offset.x}px ${offset.y}px` } : undefined
            }
            onPointerDown={(event) => {
              setHelpOpen(false);
              beginDrag(event);
            }}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            // Radix prevents touchstart by default, which would swallow tap/drag.
            onTouchStartCapture={(event) => event.stopPropagation()}
            onClick={(event) => {
              setHelpOpen(false);
              if (event.detail === 0 || !dragged.current) onToggle();
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none grid size-6 place-items-center [&>span]:col-start-1 [&>span]:row-start-1"
            >
              <span
                className={`${iconTransition} ${open ? "-rotate-45 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100"}`}
              >
                <Sparkles className="size-6" />
              </span>
              <span
                className={`${iconTransition} ${open ? "rotate-0 scale-100 opacity-100" : "rotate-45 scale-75 opacity-0"}`}
              >
                <X className="size-5" />
              </span>
            </span>
          </Button>
        </HoverCardTrigger>
        {!open && (
          <VoiceTranscriptHelp
            mode={mode}
            draft={draft}
            retry
            side={top ? "bottom" : "top"}
            align={left ? "start" : "end"}
            note={
              showHeader
                ? "Alt + Shift + V uses the header launcher."
                : undefined
            }
          />
        )}
      </HoverCard>
      <FadePresence
        visible={open}
        id="floating-voice-panel"
        className={`pms-voice-panel absolute flex max-h-[calc(100dvh-6rem)] w-max max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-y-auto rounded-2xl ${top ? "top-full mt-2 [--pms-voice-origin-y:0%]" : "bottom-full mb-2"} ${left ? "left-0 items-start [--pms-voice-origin-x:1.75rem]" : "right-0 items-end"}`}
      >
        {children}
      </FadePresence>
    </section>
  );
}

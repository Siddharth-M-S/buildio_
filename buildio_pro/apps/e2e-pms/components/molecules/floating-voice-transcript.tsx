"use client";

import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { Button } from "@workspace/ui/components/button";
import { Square } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { VoiceAgentPanel } from "@/components/molecules/voice-agent-panel";
import { VoiceCommandExamples } from "@/components/molecules/voice-command-examples";
import { VoiceCommandReview } from "@/components/molecules/voice-command-review";
import { VoiceCornerLauncher } from "@/components/molecules/voice-corner-launcher";
import { VoiceTranscriptTrigger } from "@/components/molecules/voice-transcript-help";
import { VoiceTranscriptMode } from "@/components/molecules/voice-transcript-mode";
import { VoiceTranscriptPanel } from "@/components/molecules/voice-transcript-panel";
import { useVoiceTranscript } from "@/hooks/use-voice-transcript";
import type { VoiceSettings } from "@/lib/voice-settings";
import type { VoiceSurface } from "@/lib/voice-visibility-preference";

const microphoneDelaySeconds = 2;

export function FloatingVoiceTranscript({
  gatewayEnabled,
  browserSpeech,
  showHeader,
  showFloating,
}: {
  gatewayEnabled: boolean;
  browserSpeech: VoiceSettings["browser"];
  showHeader: boolean;
  showFloating: boolean;
}) {
  const voice = useVoiceTranscript(gatewayEnabled, browserSpeech);
  const [surface, setSurface] = useState<VoiceSurface | null>(null);
  const [pendingSurface, setPendingSurface] = useState<VoiceSurface | null>(
    null,
  );
  const headerRef = useRef<HTMLButtonElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);
  const open = surface !== null || pendingSurface !== null;
  const headerActive = surface === "header";
  const headerOpen = headerActive || pendingSurface === "header";
  const floatingActive = surface === "floating";
  const floatingOpen = floatingActive || pendingSurface === "floating";
  const activeTrigger =
    (surface ?? pendingSurface) === "header" ? headerRef : launcherRef;

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.isComposing) return;
    const { altKey, shiftKey, ctrlKey, metaKey, code, key } = event;
    if (altKey && shiftKey && !ctrlKey && !metaKey) {
      if (code === "KeyV" && surface === null) {
        event.preventDefault();
        start(pendingSurface ?? (showHeader ? "header" : "floating"));
      } else if (code === "KeyR" && surface !== null && voice.canRetry) {
        event.preventDefault();
        retry();
      }
    } else if (
      key === "Escape" &&
      open &&
      !altKey &&
      !shiftKey &&
      !ctrlKey &&
      !metaKey
    ) {
      event.preventDefault();
      dismiss();
    } else if (
      surface !== null &&
      key === "Enter" &&
      (ctrlKey || metaKey) &&
      !altKey &&
      !shiftKey
    ) {
      const button =
        runRef.current ?? (voice.confirmDisabled ? null : confirmRef.current);
      if (!button) return;
      event.preventDefault();
      if (!button.disabled) button.click();
    }
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events read the current state.
  }, []);

  const syncVisibility = useEffectEvent(() => {
    if (surface && !isVisible(surface)) dismiss();
    else if (pendingSurface && !isVisible(pendingSurface))
      setPendingSurface(null);
  });

  const startPending = useEffectEvent((target: VoiceSurface) => {
    if (pendingSurface === target) start(target);
  });

  useEffect(() => {
    syncVisibility();
    if (!pendingSurface || surface !== null) return;
    const timer = window.setTimeout(
      () => startPending(pendingSurface),
      microphoneDelaySeconds * 1000,
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events read the current state.
  }, [pendingSurface, showFloating, showHeader, surface]);

  function isVisible(target: VoiceSurface) {
    return target === "header" ? showHeader : showFloating;
  }

  function start(nextSurface: VoiceSurface) {
    if (surface !== null || !isVisible(nextSurface)) return;
    setPendingSurface(null);
    setSurface(nextSurface);
    (nextSurface === "header" ? headerRef : launcherRef).current?.focus();
    voice.start();
  }

  function dismiss() {
    voice.reset();
    setSurface(null);
    setPendingSurface(null);
    activeTrigger.current?.focus();
  }

  function retry() {
    activeTrigger.current?.focus();
    voice.reset();
    voice.start();
  }

  const [firstOption, ...otherOptions] = voice.options;
  const headerCloseLabel = voice.reviewing ? "Close" : "Cancel";
  const settings = !open && (
    <>
      <VoiceCommandExamples />
      {gatewayEnabled && (
        <VoiceTranscriptMode mode={voice.mode} onChange={voice.setMode} />
      )}
    </>
  );
  const confirmButton = !voice.reviewing && (
    <Button
      ref={confirmRef}
      type="button"
      aria-keyshortcuts="Control+Enter Meta+Enter"
      title={`${voice.confirmLabel} (Ctrl+Enter or ⌘+Enter)`}
      size="sm"
      onClick={() => voice.confirm(() => activeTrigger.current?.focus())}
      disabled={voice.confirmDisabled}
      focusableWhenDisabled
      className="max-sm:min-h-11 aria-disabled:opacity-50"
    >
      {voice.confirmLabel}
      {voice.confirmLabel === "Stop" && <Square aria-hidden="true" />}
    </Button>
  );
  function renderAgentPanel(target: VoiceSurface) {
    const active = surface === target;
    const blocked = surface !== null && !active;
    return (
      <VoiceAgentPanel
        wide={gatewayEnabled && voice.mode === "compare"}
        idleMessage={
          active
            ? undefined
            : blocked
              ? "A voice command is active in the header."
              : `Microphone starts in ${microphoneDelaySeconds} seconds. Click to start now.`
        }
        mediaStream={active ? voice.mediaStream : null}
        onRetry={active && voice.canRetry ? retry : undefined}
        onStart={
          pendingSurface === target && !blocked
            ? () => start(target)
            : undefined
        }
        modeControl={
          gatewayEnabled && (
            <VoiceTranscriptMode
              mode={voice.mode}
              onChange={voice.setMode}
              disabled={surface !== null}
              className="w-full"
            />
          )
        }
        action={active && confirmButton}
      >
        {active && voice.panel && (
          <VoiceTranscriptPanel {...voice.panel} embedded />
        )}
        {active && firstOption && (
          <VoiceCommandReview
            options={[firstOption, ...otherOptions]}
            onDone={dismiss}
            runButtonRef={runRef}
            embedded
          />
        )}
      </VoiceAgentPanel>
    );
  }

  return (
    <>
      {showHeader && (
        <section
          aria-label="Voice transcription"
          className="relative ml-auto flex shrink-0 items-center gap-1 sm:gap-2"
        >
          {settings}
          <VoiceTranscriptTrigger
            ref={headerRef}
            open={headerOpen}
            recording={headerOpen && voice.listening}
            label={headerOpen ? headerCloseLabel : "Start voice command"}
            mode={gatewayEnabled ? voice.mode : "browser"}
            disabled={floatingActive}
            onClick={headerOpen ? dismiss : () => setPendingSurface("header")}
          />
          <FadePresence
            visible={headerOpen}
            id="workspace-voice-panel"
            className="absolute top-full right-0 z-20 mt-2 max-h-[calc(100dvh-4.5rem)] w-max max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl"
          >
            {renderAgentPanel("header")}
          </FadePresence>
        </section>
      )}
      {showFloating && (
        <VoiceCornerLauncher
          launcherRef={launcherRef}
          open={floatingOpen}
          recording={floatingActive && voice.listening}
          mode={gatewayEnabled ? voice.mode : "browser"}
          showHeader={showHeader}
          onToggle={() => {
            if (floatingActive) dismiss();
            else setPendingSurface(floatingOpen ? null : "floating");
          }}
        >
          {renderAgentPanel("floating")}
        </VoiceCornerLauncher>
      )}
    </>
  );
}

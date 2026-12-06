"use client";

import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { DraftVoice } from "@/components/molecules/rfq-draft-voice";
import { VoiceCommandExamples } from "@/components/molecules/voice-command-examples";
import { VoiceCornerLauncher } from "@/components/molecules/voice-corner-launcher";
import { VoiceTranscriptTrigger } from "@/components/molecules/voice-transcript-help";
import { VoiceTranscriptMode } from "@/components/molecules/voice-transcript-mode";
import { WorkspaceVoicePanel } from "@/components/molecules/workspace-voice-panel";
import { useVoiceTranscript } from "@/hooks/use-voice-transcript";
import type { VoiceSettings } from "@/lib/voice-settings";
import type { VoiceSurface } from "@/lib/voice-visibility-preference";

const microphoneDelaySeconds = 2;

export function FloatingVoiceTranscript({
  gatewayEnabled,
  browserSpeech,
  showHeader,
  showFloating,
  draft,
}: {
  gatewayEnabled: boolean;
  browserSpeech: VoiceSettings["browser"];
  showHeader: boolean;
  showFloating: boolean;
  draft?: DraftVoice;
}) {
  const voice = useVoiceTranscript(
    gatewayEnabled,
    browserSpeech,
    draft && "rfq-draft",
  );
  const [muted, setMuted] = useState(false);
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
    const target = event.target instanceof Element ? event.target : null;
    if (
      target?.closest(
        '[role="dialog"], [role="listbox"], [role="combobox"][aria-expanded="true"]',
      )
    )
      return;
    const { altKey, shiftKey, ctrlKey, metaKey, code, key } = event;
    const inPanel =
      target === activeTrigger.current ||
      !!target?.closest("#workspace-voice-panel, #floating-voice-panel");
    if (altKey && shiftKey && !ctrlKey && !metaKey) {
      if (code === "KeyV" && surface === null && !draft?.blocked) {
        event.preventDefault();
        const preferred =
          pendingSurface ?? (showHeader ? "header" : "floating");
        if (draft) openDraft(preferred);
        else start(preferred);
      } else if (
        code === "KeyR" &&
        surface !== null &&
        voice.canRetry &&
        (!draft || (inPanel && !draft.blocked && !draft.working))
      ) {
        event.preventDefault();
        retry();
      }
    } else if (
      key === "Escape" &&
      open &&
      (!draft || inPanel) &&
      !altKey &&
      !shiftKey &&
      !ctrlKey &&
      !metaKey
    ) {
      event.preventDefault();
      dismiss();
    } else if (
      surface !== null &&
      (!draft || inPanel) &&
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
    if (!pendingSurface || (surface && surface !== pendingSurface)) return;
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
    if ((surface && surface !== nextSurface) || !isVisible(nextSurface)) return;
    setPendingSurface(null);
    if (draft?.blocked || draft?.working) return;
    setSurface(nextSurface);
    (nextSurface === "header" ? headerRef : launcherRef).current?.focus();
    voice.start();
  }

  function openDraft(nextSurface: VoiceSurface) {
    if (!isVisible(nextSurface) || draft?.blocked) return;
    setSurface(nextSurface);
    if (!draft?.working) setPendingSurface(nextSurface);
  }

  function dismiss() {
    voice.reset();
    setSurface(null);
    setPendingSurface(null);
    activeTrigger.current?.focus();
  }

  function retry() {
    if (draft) setPendingSurface(null);
    activeTrigger.current?.focus();
    voice.reset();
    voice.start();
  }

  const headerCloseLabel =
    (draft && !voice.capturing) || voice.reviewing ? "Close" : "Cancel";
  const settings = !draft && !open && (
    <>
      <VoiceCommandExamples />
      {gatewayEnabled && (
        <VoiceTranscriptMode mode={voice.mode} onChange={voice.setMode} />
      )}
    </>
  );
  function renderPanel(target: VoiceSurface) {
    return (
      <WorkspaceVoicePanel
        voice={voice}
        draft={draft}
        gatewayEnabled={gatewayEnabled}
        active={surface === target}
        sessionOpen={surface !== null}
        pending={pendingSurface === target}
        idleSeconds={microphoneDelaySeconds}
        muted={muted}
        onMute={() => setMuted(!muted)}
        onDismiss={dismiss}
        onRetry={retry}
        onStart={() => start(target)}
        onType={() => setPendingSurface(null)}
        focusTrigger={() => activeTrigger.current?.focus()}
        confirmRef={confirmRef}
        runRef={runRef}
      />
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
            label={
              headerOpen
                ? headerCloseLabel
                : draft
                  ? "Fill by voice"
                  : "Start voice command"
            }
            draft={!!draft}
            mode={gatewayEnabled ? voice.mode : "browser"}
            disabled={floatingActive || (!headerOpen && draft?.blocked)}
            onClick={
              headerOpen
                ? dismiss
                : () =>
                    draft ? openDraft("header") : setPendingSurface("header")
            }
          />
          <FadePresence
            visible={headerOpen}
            id="workspace-voice-panel"
            className="absolute top-full right-0 z-20 mt-2 max-h-[calc(100dvh-4.5rem)] w-max max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl"
          >
            {renderPanel("header")}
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
          draft={!!draft}
          disabled={
            !!draft && (headerActive || (!floatingOpen && draft.blocked))
          }
          onToggle={() => {
            if (floatingActive) dismiss();
            else if (draft) openDraft("floating");
            else setPendingSurface(floatingOpen ? null : "floating");
          }}
        >
          {renderPanel("floating")}
        </VoiceCornerLauncher>
      )}
    </>
  );
}

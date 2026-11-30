"use client";

import { Button } from "@workspace/ui/components/button";
import { useState, useTransition } from "react";

import { saveVoiceSettings } from "@/actions/voice-settings";
import { VoiceModelOptionsList } from "@/components/molecules/voice-model-options-list";
import { installOnDeviceSpeech } from "@/lib/browser-speech";
import type { VoiceModelOptions, VoiceSettings } from "@/lib/voice-settings";

const sections = [
  { key: "browser", label: "Browser transcript" },
  { key: "transcription", label: "AI transcript" },
  { key: "command", label: "Voice actions" },
] as const satisfies { key: keyof VoiceSettings; label: string }[];

type Section = (typeof sections)[number]["key"];

export function VoiceConfig({
  settings,
  options,
  updatedAt,
}: {
  settings: VoiceSettings;
  options: VoiceModelOptions;
  updatedAt: number | null;
}) {
  const [section, setSection] = useState<Section>("browser");
  const [draft, setDraft] = useState(settings);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [installStatus, setInstallStatus] = useState("");
  const [installing, setInstalling] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, startTransition] = useTransition();

  function update(value: VoiceSettings[Section]) {
    setError("");
    setSaved(false);
    setDraft((current) => ({ ...current, [section]: value }));
  }

  function discard() {
    setDraft(settings);
    setError("");
    setSaved(false);
  }

  function save() {
    setError("");
    startTransition(async () => {
      const success = await saveVoiceSettings(draft).catch(() => false);
      if (!success) {
        setError("Could not save preferences. Try again.");
        return;
      }
      setSaved(true);
    });
  }

  async function installSpeech() {
    setInstalling(true);
    setInstallStatus("Installing English speech pack…");
    try {
      const installed = await installOnDeviceSpeech();
      setInstallStatus(
        installed
          ? "English speech pack installed."
          : "English speech pack installation is unavailable in this browser.",
      );
    } catch {
      setInstallStatus("Could not install the English speech pack.");
    } finally {
      setInstalling(false);
    }
  }

  const sectionOptions = options[section];
  const changed = sections.some(({ key }) => draft[key] !== settings[key]);
  const sectionLabel = sections.find(({ key }) => key === section)?.label;
  const selected = draft[section];
  const selectedIsAvailable = sectionOptions.some(
    (option) => option.value === selected,
  );
  const query = search.trim().toLowerCase();
  const visibleOptions =
    section === "browser"
      ? sectionOptions
      : sectionOptions.filter((option) =>
          `${option.label} ${option.value}`.toLowerCase().includes(query),
        );

  return (
    <section
      aria-labelledby="voice-config-heading"
      className="flex h-[clamp(24rem,calc(100dvh-26rem),36rem)] min-w-0 flex-col overflow-hidden rounded-xl border bg-card sm:h-[clamp(24rem,calc(100dvh-24rem),36rem)]"
    >
      <header className="border-b px-5 py-4 sm:px-6">
        <h2 id="voice-config-heading">Voice configuration</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Preferences are saved for this browser.
        </p>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] sm:grid-cols-[12rem_minmax(0,1fr)] sm:grid-rows-1">
        <nav
          aria-label="Voice settings sections"
          data-section={section}
          className="pms-config-nav overflow-x-auto border-b bg-muted/40 p-3 sm:overflow-x-hidden sm:overflow-y-auto sm:border-r sm:border-b-0"
        >
          {sections.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={section === key}
              onClick={() => {
                setSection(key);
                setSearch("");
              }}
              className="relative z-10 rounded-md px-3 text-left text-sm whitespace-nowrap hover:bg-muted/55 aria-pressed:font-medium"
            >
              {label}
            </button>
          ))}
        </nav>
        <div
          key={section}
          className="pms-fade min-h-0 min-w-0 overflow-y-auto px-5 py-4 [scrollbar-gutter:stable] sm:px-6"
        >
          <div className="space-y-3 pb-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <h3 className="text-sm font-medium">{sectionLabel}</h3>
              {section !== "browser" && (
                <span className="text-xs text-muted-foreground">
                  {updatedAt
                    ? `${sectionOptions.length} models`
                    : "Default models"}
                </span>
              )}
            </div>
            {section !== "browser" && (
              <label className="block">
                <span className="sr-only">
                  Search models by name or provider
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search models or providers"
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
            )}
            {!selectedIsAvailable && (
              <p className="text-xs text-muted-foreground">
                {updatedAt
                  ? "This saved model is missing from the catalog. Choose a listed model."
                  : "The catalog is unavailable. Your saved model can be kept."}
              </p>
            )}
          </div>
          <VoiceModelOptionsList
            options={visibleOptions}
            label={sectionLabel}
            selected={selected}
            disabled={pending}
            showModelIds={section !== "browser"}
            onSelect={update}
          />
          {section === "browser" && draft.browser === "on-device" && (
            <div className="pms-fade mt-3 space-y-2 border-t pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending || installing}
                onClick={installSpeech}
              >
                {installing ? "Installing…" : "Install English speech pack"}
              </Button>
              {installStatus && (
                <p
                  key={installStatus}
                  role="status"
                  className="pms-fade text-sm"
                >
                  {installStatus}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <footer className="flex min-h-16 flex-wrap items-center justify-end gap-2 border-t px-5 py-3 sm:px-6">
        <div className="min-w-0 flex-1 text-sm">
          <p role="alert" className="text-destructive">
            {error}
          </p>
          <p role="status" className="text-muted-foreground">
            {saved && "Preferences saved."}
          </p>
        </div>
        <Button
          variant="outline"
          disabled={pending || !changed}
          onClick={discard}
        >
          Discard changes
        </Button>
        <Button
          className="min-w-20"
          disabled={pending || !changed}
          onClick={save}
        >
          <span key={String(pending)} className="pms-fade">
            {pending ? "Saving…" : "Save"}
          </span>
        </Button>
      </footer>
    </section>
  );
}

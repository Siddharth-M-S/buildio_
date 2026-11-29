"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { Settings2 } from "lucide-react";
import { useState, useTransition } from "react";

import { saveVoiceSettings } from "@/actions/voice-settings";
import { AiAuditModelOptions } from "@/components/molecules/ai-audit-model-options";
import { installOnDeviceSpeech } from "@/lib/browser-speech";
import type { VoiceModelOptions, VoiceSettings } from "@/lib/voice-settings";

const sections = [
  { key: "browser", label: "Browser transcript" },
  { key: "transcription", label: "AI transcript" },
  { key: "command", label: "Voice actions" },
] as const satisfies { key: keyof VoiceSettings; label: string }[];

type Section = (typeof sections)[number]["key"];

export function AiAuditConfig({
  settings,
  options,
  updatedAt,
}: {
  settings: VoiceSettings;
  options: VoiceModelOptions;
  updatedAt: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<Section>("browser");
  const [draft, setDraft] = useState(settings);
  const [error, setError] = useState("");
  const [installStatus, setInstallStatus] = useState("");
  const [installing, setInstalling] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, startTransition] = useTransition();

  function update(value: VoiceSettings[Section]) {
    setDraft((current) => ({ ...current, [section]: value }));
  }

  function save() {
    setError("");
    startTransition(async () => {
      const saved = await saveVoiceSettings(draft).catch(() => false);
      if (!saved) {
        setError("Could not save preferences. Try again.");
        return;
      }
      setOpen(false);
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
    <Dialog
      animated
      open={open}
      onOpenChange={(nextOpen) => {
        if (pending) return;
        setOpen(nextOpen);
        if (nextOpen) {
          setDraft(settings);
          setSection("browser");
          setSearch("");
          setError("");
        }
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <Settings2 aria-hidden="true" />
            Config
          </Button>
        }
      />
      <DialogContent className="h-[min(36rem,85dvh)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-5 py-4 pr-12 text-left sm:px-6">
          <DialogTitle>Voice settings</DialogTitle>
          <DialogDescription>
            Preferences are saved for this browser.
          </DialogDescription>
        </DialogHeader>
        <div className="grid min-h-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden sm:grid-cols-[12rem_minmax(0,1fr)] sm:grid-rows-1">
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
          <section
            key={section}
            aria-label={sectionLabel}
            className="pms-fade grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden px-5 py-4 sm:px-6"
          >
            <div className="space-y-3 pb-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <h2 className="text-sm font-medium">{sectionLabel}</h2>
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
            <AiAuditModelOptions
              options={visibleOptions}
              label={sectionLabel}
              selected={selected}
              disabled={pending}
              showModelIds={section !== "browser"}
              onSelect={update}
            />
            {section === "browser" && draft.browser === "on-device" && (
              <div className="pms-fade space-y-2 border-t pt-3">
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
          </section>
        </div>
        <DialogFooter className="flex-row items-center justify-end border-t px-5 py-3 sm:px-6">
          <p role="alert" className="min-w-0 flex-1 text-xs text-destructive">
            {error}
          </p>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button className="min-w-20" disabled={pending} onClick={save}>
            <span key={String(pending)} className="pms-fade">
              {pending ? "Saving…" : "Save"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

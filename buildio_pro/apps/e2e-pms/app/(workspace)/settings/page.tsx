import { VoiceConfig } from "@/components/molecules/voice-config";
import { VoiceVisibilitySetting } from "@/components/molecules/voice-visibility-setting";
import { requireSession } from "@/lib/session";
import { getVoiceModelOptions } from "@/lib/voice-model-catalog";
import { getVoiceSettings } from "@/lib/voice-settings-cookie";
import { getVoiceVisibility } from "@/lib/voice-visibility-preference";

export default async function SettingsPage() {
  const { user } = await requireSession();
  const [settings, { options, updatedAt }, visibility] = await Promise.all([
    getVoiceSettings(user.id),
    getVoiceModelOptions(),
    getVoiceVisibility(user.id),
  ]);

  return (
    <>
      <header className="page-heading">
        <h1>Settings</h1>
      </header>
      <div className="grid gap-4">
        <VoiceVisibilitySetting initialValues={visibility} />
        <VoiceConfig
          settings={settings}
          options={options}
          updatedAt={updatedAt}
        />
      </div>
    </>
  );
}

"use client";

import { type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import {
  type ComponentProps,
  type ReactNode,
  useSyncExternalStore,
} from "react";

import { Button } from "@workspace/ui/components/button";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";

const modes = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
] as const;

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function useThemeControl() {
  const mounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const { theme, forcedTheme, themes, setTheme } = useTheme();
  const available = modes.filter((mode) => themes.includes(mode.value));
  const current = available.find(
    (mode) => mode.value === (forcedTheme ?? theme),
  );

  return {
    available,
    current,
    disabled: !mounted || !!forcedTheme,
    mounted,
    setTheme,
  };
}

type ThemeButtonProps = Pick<
  ComponentProps<typeof Button>,
  "className" | "size"
>;

type ThemeToggleProps = ThemeButtonProps & {
  transition?: (update: () => void) => void;
  renderIcon?: (
    Icon: LucideIcon,
    mode: (typeof modes)[number]["value"],
  ) => ReactNode;
};

export function ThemeToggle({
  className,
  size = "icon",
  transition,
  renderIcon,
}: ThemeToggleProps) {
  const { available, current, disabled, mounted, setTheme } = useThemeControl();
  const index = current ? available.indexOf(current) : -1;
  const next = available[(index + 1) % available.length];
  const Icon = (mounted && current?.Icon) || Monitor;
  const label = mounted && current ? `Theme: ${current.label}` : "Theme";
  const actionLabel =
    mounted && next && !disabled ? `${label}. Switch to ${next.label}` : label;

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      className={className}
      aria-label={actionLabel}
      title={actionLabel}
      disabled={disabled || !next}
      onClick={() => {
        if (!next) return;
        const update = () => setTheme(next.value);
        if (transition) transition(update);
        else update();
      }}
    >
      {renderIcon ? (
        renderIcon(Icon, (mounted && current?.value) || "system")
      ) : (
        <Icon aria-hidden="true" />
      )}
    </Button>
  );
}

export function ThemePreference() {
  const { available, current, disabled, mounted, setTheme } = useThemeControl();

  return (
    <fieldset className="grid gap-2" disabled={disabled}>
      <legend className="mb-2 text-sm font-medium">Theme</legend>
      <RadioGroup
        aria-label="Theme"
        className="flex flex-wrap gap-x-4 gap-y-2"
        disabled={disabled}
        value={mounted ? (current?.value ?? "") : ""}
        onValueChange={(value) => {
          if (typeof value === "string") setTheme(value);
        }}
      >
        {available.map(({ value, label, Icon }) => (
          <label key={value} className="flex items-center gap-2 py-1 text-sm">
            <RadioGroupItem value={value} />
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </label>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

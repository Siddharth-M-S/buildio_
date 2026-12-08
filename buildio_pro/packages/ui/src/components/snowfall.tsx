"use client";

import { Snowflake } from "lucide-react";
import {
  type CSSProperties,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
} from "react";

import { Button } from "@workspace/ui/components/button";
import { Switch } from "@workspace/ui/components/switch";
import {
  isSnowfallSeason,
  millisecondsUntilLocalMidnight,
  type SnowfallStartDay,
} from "@workspace/ui/lib/snowfall-season";
import { cn } from "@workspace/ui/lib/utils";

import styles from "./snowfall.module.css";

type SnowfallProps = { storageKey: string; startDay: SnowfallStartDay };
type Preference = "seasonal" | "on" | "off";

const preferenceEvent = "workspace:snowfall-preference";
const temporaryPreferences = new Map<string, Preference>();
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function parsePreference(value: string | null): Preference {
  return value === "on" || value === "off" ? value : "seasonal";
}

function readPreference(key: string) {
  const temporary = temporaryPreferences.get(key);
  if (temporary !== undefined) return temporary;

  try {
    return parsePreference(window.localStorage.getItem(key));
  } catch {
    return "seasonal";
  }
}

function writePreference(key: string, preference: Preference) {
  try {
    window.localStorage.setItem(key, preference);
    temporaryPreferences.delete(key);
  } catch {
    temporaryPreferences.set(key, preference);
  }

  window.dispatchEvent(new Event(preferenceEvent));
}

function subscribeToPreferences(onChange: () => void) {
  window.addEventListener(preferenceEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(preferenceEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function subscribeToSeason(onChange: () => void) {
  let timer: number;

  function refresh() {
    window.clearTimeout(timer);
    timer = window.setTimeout(
      refresh,
      millisecondsUntilLocalMidnight(new Date()),
    );
    onChange();
  }

  refresh();
  window.addEventListener("focus", refresh);
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", refresh);
    window.removeEventListener("pageshow", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}

function subscribeToReducedMotion(onChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function usePreference(storageKey: string) {
  return useSyncExternalStore(
    subscribeToPreferences,
    () => readPreference(storageKey),
    (): Preference => "seasonal",
  );
}

function useSeason(startDay: SnowfallStartDay) {
  return useSyncExternalStore(
    subscribeToSeason,
    () => isSnowfallSeason(new Date(), startDay),
    () => false,
  );
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
}

const layers = [
  { count: 10, size: 4, speed: 26, drift: 18, glyph: "•" },
  { count: 8, size: 7, speed: 18, drift: 28, glyph: "•" },
  { count: 6, size: 11, speed: 12, drift: 38, glyph: "❄︎" },
].map(({ count, size, speed, drift, glyph }, depth) => ({
  glyph,
  depth,
  flakes: Array.from({ length: count }, (_, index) => {
    const duration = speed + ((index * 7) % 9);
    return {
      left: `${2 + ((index * 37 + depth * 13) % 96)}%`,
      fontSize: `${size + ((index * 5) % 4)}px`,
      animationDuration: `${duration}s`,
      animationDelay: `-${(((index * 3 + depth) % 11) * duration) / 11}s`,
      "--snowfall-drift": `${index % 2 === 0 ? drift : -drift}px`,
    } as CSSProperties;
  }),
}));

export function SnowfallBackground({
  storageKey,
  startDay,
  className,
}: SnowfallProps & { className?: string }) {
  const preference = usePreference(storageKey);
  const inSeason = useSeason(startDay);
  const active = preference === "on" || (preference === "seasonal" && inSeason);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!active || !layer) return;

    let inView = false;

    function updatePlayback() {
      if (layer) layer.dataset.playing = String(inView && !document.hidden);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? false;
      updatePlayback();
    });
    observer.observe(layer);
    document.addEventListener("visibilitychange", updatePlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updatePlayback);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={cn(styles.background, "absolute inset-0", className)}
    >
      {layers.map(({ glyph, depth, flakes }) => (
        <div key={depth} className={styles.layer} data-depth={depth}>
          {flakes.map((style) => (
            <span key={style.left} className={styles.flake} style={style}>
              {glyph}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SnowfallPreference({ storageKey, startDay }: SnowfallProps) {
  const preference = usePreference(storageKey);
  const inSeason = useSeason(startDay);
  const reducedMotion = useReducedMotion();
  const switchId = useId();
  const active =
    !reducedMotion &&
    (preference === "on" || (preference === "seasonal" && inSeason));

  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <div className="space-y-1">
        <label htmlFor={switchId} className="flex items-center gap-2">
          <Snowflake aria-hidden="true" className="size-4" />
          Snowfall
        </label>
        {reducedMotion && (
          <p
            id={`${switchId}-description`}
            className="text-xs text-muted-foreground"
          >
            Off while reduced motion is enabled.
          </p>
        )}
      </div>
      <Switch
        id={switchId}
        checked={active}
        disabled={reducedMotion}
        aria-describedby={reducedMotion ? `${switchId}-description` : undefined}
        onCheckedChange={(checked) =>
          writePreference(storageKey, checked ? "on" : "off")
        }
      />
    </div>
  );
}

export function SnowfallShortcut({ storageKey, startDay }: SnowfallProps) {
  const preference = usePreference(storageKey);
  const inSeason = useSeason(startDay);
  const reducedMotion = useReducedMotion();

  if (!inSeason) return null;

  const active = preference !== "off" && !reducedMotion;
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "outline"}
      size="icon"
      aria-label="Snowfall"
      aria-pressed={active}
      title={
        reducedMotion
          ? "Snowfall is off because reduced motion is enabled"
          : "Snowfall"
      }
      disabled={reducedMotion}
      onClick={() => writePreference(storageKey, active ? "off" : "seasonal")}
    >
      <Snowflake aria-hidden="true" />
    </Button>
  );
}

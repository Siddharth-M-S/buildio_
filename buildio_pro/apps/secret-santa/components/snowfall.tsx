"use client";

import { Button } from "@workspace/ui/components/button";
import { Snowflake } from "lucide-react";
import { type CSSProperties, useState, useSyncExternalStore } from "react";

import styles from "./snowfall.module.css";

const storageKey = "secret-santa:snowfall";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const flakes = Array.from({ length: 16 }, (_, index) => {
  const duration = 12 + ((index * 7) % 11);

  return {
    left: `${3 + ((index * 37) % 94)}%`,
    fontSize: `${9 + ((index * 5) % 7)}px`,
    animationDuration: `${duration}s`,
    animationDelay: `-${(((index * 3) % 16) * duration) / 16}s`,
    "--drift": `${index % 2 === 0 ? 32 : -32}px`,
  } as CSSProperties;
});

function subscribe(onChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function readSnowfall() {
  if (window.matchMedia(reducedMotionQuery).matches) return "reduced";

  try {
    return window.localStorage.getItem(storageKey) === "off" ? "off" : "on";
  } catch {
    return "on";
  }
}

function readServerSnowfall() {
  return "loading" as const;
}

export function Snowfall() {
  const savedSetting = useSyncExternalStore(
    subscribe,
    readSnowfall,
    readServerSnowfall,
  );
  const [preference, setPreference] = useState<boolean | null>(null);
  const canAnimate = savedSetting !== "reduced" && savedSetting !== "loading";
  const active = canAnimate && (preference ?? (savedSetting === "on"));

  function toggle() {
    setPreference(!active);
    try {
      window.localStorage.setItem(storageKey, active ? "off" : "on");
    } catch {
      // The toggle still works for this visit when storage is unavailable.
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={active ? "secondary" : "outline"}
        size="icon"
        aria-label="Snowfall"
        aria-pressed={active}
        title={
          savedSetting === "reduced"
            ? "Snowfall is off because reduced motion is enabled"
            : "Snowfall"
        }
        disabled={!canAnimate}
        onClick={toggle}
      >
        <Snowflake aria-hidden="true" />
      </Button>
      {active && (
        <div aria-hidden="true" className={styles.layer}>
          {flakes.map((style) => (
            <span key={style.left} className={styles.flake} style={style}>
              ❄︎
            </span>
          ))}
        </div>
      )}
    </>
  );
}

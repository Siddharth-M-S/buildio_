"use client";

import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { useEffect, useRef } from "react";

const PULSE = { scale: [1, 1.07, 1] };

export function useChangeEmphasis<T extends HTMLElement>(
  value: string | null,
  keyframes: PropertyIndexedKeyframes = PULSE,
) {
  const elementRef = useRef<T>(null);
  const previous = useRef(value);
  const reduceMotion = useShouldReduceMotion();

  useEffect(() => {
    const changed = !Object.is(previous.current, value);
    previous.current = value;
    if (!changed || value === null || reduceMotion) return;

    const animation = elementRef.current?.animate?.(keyframes, {
      duration: 240,
      easing: "ease-out",
    });
    return () => animation?.cancel();
  }, [keyframes, reduceMotion, value]);

  return elementRef;
}

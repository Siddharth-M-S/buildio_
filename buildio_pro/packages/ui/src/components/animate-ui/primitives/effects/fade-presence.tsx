"use client";

import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import type { ComponentPropsWithoutRef } from "react";

type FadePanelProps = Pick<
  ComponentPropsWithoutRef<"div">,
  "id" | "className" | "children"
>;

function FadePresence({
  visible,
  ...props
}: FadePanelProps & { visible: boolean }) {
  const reduceMotion = useShouldReduceMotion();
  return (
    <AnimatePresence initial={false}>
      {visible && <FadePanel {...props} reduceMotion={reduceMotion} />}
    </AnimatePresence>
  );
}

function FadePanel({
  reduceMotion,
  ...props
}: FadePanelProps & { reduceMotion: boolean }) {
  const present = useIsPresent();
  return (
    <motion.div
      {...props}
      inert={!present}
      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.15, ease: "easeOut" }}
    />
  );
}

export { FadePresence, useIsPresent };

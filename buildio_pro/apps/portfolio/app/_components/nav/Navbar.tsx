"use client";

import { ThemeToggle } from "@workspace/ui/components/theme-toggle";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import Icon from "./Icon";

export function Navbar() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="w-full flex-row items-center justify-between gap-10 px-4 py-2 flex">
      <Icon />
      <ThemeToggle
        renderIcon={(ThemeIcon, mode) =>
          reduceMotion ? (
            <ThemeIcon aria-hidden="true" />
          ) : (
            <span className="grid" aria-hidden="true">
              <AnimatePresence initial={false}>
                <motion.span
                  key={mode}
                  className="col-start-1 row-start-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                >
                  <ThemeIcon />
                </motion.span>
              </AnimatePresence>
            </span>
          )
        }
      />
    </div>
  );
}

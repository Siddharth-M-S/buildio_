"use client";

import { motion } from "motion/react";
import Image from "next/image";
import type { ReactNode } from "react";

import { BUILDIO_APPS } from "@workspace/ui/apps";
import { Github } from "@workspace/ui/components/animate-ui/components/community/brand-icons";

import "./more-apps.css";

type MoreAppsProps = {
  /** Slug of the app rendering the strip; hides that app's own pill. */
  current?: string;
  children?: ReactNode;
};

export function MoreAppsFooter({ current, children }: MoreAppsProps) {
  const hub = BUILDIO_APPS.find((app) => app.slug === "web");
  const pills = BUILDIO_APPS.filter(
    (app) => app.slug !== "web" && app.slug !== current,
  );

  if (!hub) return null;

  return (
    <motion.footer
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="buildio-more-apps"
    >
      <nav aria-label="More Buildio apps" className="buildio-more-apps-nav">
        {current === "web" ? (
          <p className="buildio-more-apps-heading">Explore Buildio apps</p>
        ) : (
          <a
            href={hub.url}
            target="_blank"
            rel="noopener noreferrer"
            className="buildio-more-apps-heading"
          >
            {hub.icon && (
              <Image src={hub.icon} alt="" width={18} height={18} unoptimized />
            )}
            More from {hub.name}
          </a>
        )}
        <ul className="buildio-more-apps-links">
          {pills.map((app) => (
            <li key={app.slug}>
              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={
                  app.note === "source"
                    ? `${app.name} source code on GitHub`
                    : undefined
                }
              >
                {app.icon && (
                  <Image
                    src={app.icon}
                    alt=""
                    width={18}
                    height={18}
                    unoptimized
                  />
                )}
                {app.name}
                {app.note === "source" && (
                  <Github size={16} aria-hidden="true" focusable="false" />
                )}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </motion.footer>
  );
}

export const MoreApps = MoreAppsFooter;

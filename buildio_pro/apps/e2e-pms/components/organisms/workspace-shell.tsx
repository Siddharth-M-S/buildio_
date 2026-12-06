"use client";

import { PageTransition } from "@workspace/ui/components/animate-ui/components/page-transition";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { Separator } from "@workspace/ui/components/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar";
import { usePathname } from "next/navigation";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

import { FloatingVoiceTranscript } from "@/components/molecules/floating-voice-transcript";
import {
  WorkspaceSidebar,
  workspaceNavigation,
} from "@/components/organisms/workspace-sidebar";
import { WorkspaceVoiceContext } from "@/components/organisms/workspace-voice-context";
import type { VoiceSettings } from "@/lib/voice-settings";

export function WorkspaceShell({
  children,
  name,
  avatarSrc,
  sidebarOpen,
  gatewayEnabled,
  browserSpeech,
  showVoiceCommand,
  showFloatingVoice,
}: {
  children: ReactNode;
  name: string;
  avatarSrc?: string;
  sidebarOpen: boolean;
  gatewayEnabled: boolean;
  browserSpeech: VoiceSettings["browser"];
  showVoiceCommand: boolean;
  showFloatingVoice: boolean;
}) {
  const pathname = usePathname();
  const page = useRef<HTMLDivElement>(null);
  const [voiceHeader, setVoiceHeader] = useState<HTMLDivElement | null>(null);
  const draftPage = pathname.startsWith("/drafts/");
  const showVoice = showVoiceCommand || showFloatingVoice;

  useLayoutEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (CSS.supports("selector(:active-view-transition)") &&
        document.documentElement.matches(":active-view-transition"))
    )
      return;
    // Browser history restores and browsers without native snapshots use an entrance fade.
    const frame = requestAnimationFrame(() => {
      page.current?.animate([{ opacity: 0.75 }, { opacity: 1 }], {
        duration: 180,
        easing: "ease-out",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  const current = workspaceNavigation.find(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );

  return (
    <SidebarProvider
      defaultOpen={sidebarOpen}
      style={{ "--sidebar-width": "14rem" } as React.CSSProperties}
    >
      <WorkspaceSidebar name={name} avatarSrc={avatarSrc} pathname={pathname} />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 text-card-foreground transition-[height] ease-linear sm:gap-3 sm:px-5 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <SidebarTrigger className="max-sm:size-11" />
          <Separator
            orientation="vertical"
            className="max-sm:hidden data-[orientation=vertical]:h-4"
          />
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="hidden sm:inline-flex">
                Sourcing
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage
                  key={current?.href}
                  className="pms-fade truncate"
                >
                  {current?.label ?? "Dashboard"}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {showVoice &&
            (draftPage ? (
              <div ref={setVoiceHeader} className="ml-auto min-w-0 shrink-0" />
            ) : (
              <FloatingVoiceTranscript
                gatewayEnabled={gatewayEnabled}
                browserSpeech={browserSpeech}
                showHeader={showVoiceCommand}
                showFloating={showFloatingVoice}
              />
            ))}
        </header>
        <PageTransition
          ref={page}
          effect="fade"
          className="pms-page-transition workspace-page mx-auto w-full min-w-0 max-w-[100rem] px-4 py-6 sm:px-7 lg:px-8"
        >
          <WorkspaceVoiceContext.Provider
            value={{
              header: voiceHeader,
              gatewayEnabled,
              browserSpeech,
              showHeader: showVoiceCommand,
              showFloating: showFloatingVoice,
            }}
          >
            {children}
          </WorkspaceVoiceContext.Provider>
        </PageTransition>
      </SidebarInset>
    </SidebarProvider>
  );
}

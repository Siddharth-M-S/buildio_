"use client";

/* eslint-disable @typescript-eslint/no-deprecated -- SidebarMenuButton exposes link composition through asChild. */

import { PageTransition } from "@workspace/ui/components/animate-ui/components/page-transition";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { Separator } from "@workspace/ui/components/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import {
  FileText,
  History,
  Layers3,
  LayoutDashboard,
  ListChecks,
  Settings,
  ClipboardList,
  LogOut,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useLayoutEffect, useRef, useTransition } from "react";

import { signOut } from "@/actions/auth";
import { FloatingVoiceTranscript } from "@/components/molecules/floating-voice-transcript";
import type { VoiceSettings } from "@/lib/voice-settings";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/rfqs", label: "RFQs", icon: ClipboardList },
  { href: "/suppliers", label: "Suppliers", icon: UsersRound },
  { href: "/contracts", label: "Contracts", icon: FileText },
  { href: "/ai-audit", label: "AI audit", icon: ListChecks },
  { href: "/command-history", label: "Command history", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

function WorkspaceSidebar({
  name,
  avatarSrc,
  pathname,
}: {
  name: string;
  avatarSrc?: string;
  pathname: string;
}) {
  const { setOpenMobile } = useSidebar();
  const [signingOut, startSignOut] = useTransition();
  const activeIndex = navigation.findIndex(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );

  const closeMobileMenu = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 pt-4 pb-5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="E2E PMS">
              <Link href="/dashboard" onClick={closeMobileMenu}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Layers3 className="size-4" />
                </span>
                <span className="truncate font-semibold">E2E PMS</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Sourcing workspace</SidebarGroupLabel>
          <SidebarMenu
            className="pms-nav"
            style={{ "--pms-nav-index": activeIndex } as React.CSSProperties}
            data-active-route={activeIndex >= 0}
          >
            {navigation.map(({ href, label, icon: Icon }, index) => {
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    asChild
                    isActive={index === activeIndex}
                    tooltip={label}
                    className="pms-nav-link data-[active=true]:bg-transparent"
                  >
                    <Link
                      href={href}
                      aria-current={pathname === href ? "page" : undefined}
                      onClick={closeMobileMenu}
                    >
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu className="gap-3">
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              aria-label="Log out"
              tooltip="Log out"
              disabled={signingOut}
              onClick={() => startSignOut(signOut)}
            >
              <LogOut aria-hidden="true" />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <div className="flex h-12 items-center gap-2 rounded-lg bg-sidebar-accent px-2 text-sm text-sidebar-accent-foreground group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:px-0">
              <Avatar>
                {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground">
                  {name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <span className="truncate font-medium group-data-[collapsible=icon]:sr-only">
                {name}
              </span>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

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

  const current = navigation.find(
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
          {(showVoiceCommand || showFloatingVoice) && (
            <FloatingVoiceTranscript
              gatewayEnabled={gatewayEnabled}
              browserSpeech={browserSpeech}
              showHeader={showVoiceCommand}
              showFloating={showFloatingVoice}
            />
          )}
        </header>
        <PageTransition
          ref={page}
          effect="fade"
          className="pms-page-transition workspace-page mx-auto w-full min-w-0 max-w-[100rem] px-4 py-6 sm:px-7 lg:px-8"
        >
          {children}
        </PageTransition>
      </SidebarInset>
    </SidebarProvider>
  );
}

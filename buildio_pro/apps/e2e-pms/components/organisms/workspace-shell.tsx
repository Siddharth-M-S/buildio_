"use client";

/* eslint-disable @typescript-eslint/no-deprecated -- SidebarMenuButton exposes link composition through asChild. */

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
  Layers3,
  LayoutDashboard,
  ListChecks,
  ClipboardList,
  LogOut,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useTransition } from "react";

import { signOut } from "@/actions/auth";
import { FloatingVoiceTranscript } from "@/components/molecules/floating-voice-transcript";
import type { VoiceSettings } from "@/lib/voice-settings";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/rfqs", label: "RFQs", icon: ClipboardList },
  { href: "/suppliers", label: "Suppliers", icon: UsersRound },
  { href: "/contracts", label: "Contracts", icon: FileText },
  { href: "/ai-audit", label: "AI audit", icon: ListChecks },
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
          <SidebarMenu>
            {navigation.map(({ href, label, icon: Icon }) => {
              const active =
                pathname === href || pathname.startsWith(`${href}/`);
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton asChild isActive={active} tooltip={label}>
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
}: {
  children: ReactNode;
  name: string;
  avatarSrc?: string;
  sidebarOpen: boolean;
  gatewayEnabled: boolean;
  browserSpeech: VoiceSettings["browser"];
}) {
  const pathname = usePathname();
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
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-4 text-card-foreground transition-[height] ease-linear sm:gap-3 sm:px-5 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <SidebarTrigger />
          <Separator
            orientation="vertical"
            className="data-[orientation=vertical]:h-4"
          />
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="hidden sm:inline-flex">
                Sourcing
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate">
                  {current?.label ?? "Dashboard"}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <FloatingVoiceTranscript
            gatewayEnabled={gatewayEnabled}
            browserSpeech={browserSpeech}
          />
        </header>
        <div className="workspace-page mx-auto w-full min-w-0 max-w-[100rem] px-4 py-6 sm:px-7 lg:px-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

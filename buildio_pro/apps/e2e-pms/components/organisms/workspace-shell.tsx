"use client";

/* eslint-disable @typescript-eslint/no-deprecated -- SidebarMenuButton exposes link composition through asChild. */

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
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
  ChevronsUpDown,
  FileText,
  Layers3,
  LayoutDashboard,
  ClipboardList,
  LogOut,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useTransition } from "react";

import { signOut } from "@/actions/auth";
import { FloatingVoiceTranscript } from "@/components/molecules/floating-voice-transcript";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/rfqs", label: "RFQs", icon: ClipboardList },
  { href: "/suppliers", label: "Suppliers", icon: UsersRound },
  { href: "/contracts", label: "Contracts", icon: FileText },
];

function WorkspaceSidebar({
  name,
  pathname,
}: {
  name: string;
  pathname: string;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const [signingOut, startSignOut] = useTransition();

  const closeMobileMenu = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 pt-4 pb-5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="E2E PMS">
              <Link href="/dashboard" onClick={closeMobileMenu}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#124d40] text-white">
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
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    aria-label={`${name} account menu`}
                  />
                }
              >
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg bg-emerald-100 text-[#125d52]">
                    {name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate font-medium">{name}</span>
                <ChevronsUpDown className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side={isMobile ? "top" : "right"}
                align="end"
                className="min-w-36"
              >
                <DropdownMenuItem
                  disabled={signingOut}
                  onClick={() => startSignOut(signOut)}
                >
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
  sidebarOpen,
}: {
  children: ReactNode;
  name: string;
  sidebarOpen: boolean;
}) {
  const pathname = usePathname();
  const current = navigation.find(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );

  return (
    <SidebarProvider
      className="sourcing-shell"
      defaultOpen={sidebarOpen}
      style={{ "--sidebar-width": "14rem" } as React.CSSProperties}
    >
      <WorkspaceSidebar name={name} pathname={pathname} />
      <SidebarInset className="min-w-0 bg-[#f3f6f5]">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[#e2e9e5] bg-white px-5 transition-[height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <SidebarTrigger />
          <Separator
            orientation="vertical"
            className="data-[orientation=vertical]:h-4"
          />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>Sourcing</BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{current?.label ?? "Dashboard"}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        <div className="workspace-page mx-auto w-full min-w-0 max-w-[100rem] px-4 py-6 sm:px-7 lg:px-8">
          {children}
        </div>
      </SidebarInset>
      <FloatingVoiceTranscript />
    </SidebarProvider>
  );
}

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import {
  FileText,
  FilePenLine,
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
import { useTransition } from "react";

import { signOut } from "@/actions/auth";

export const workspaceNavigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/rfqs", label: "RFQs", icon: ClipboardList },
  { href: "/drafts", label: "RFQ drafts", icon: FilePenLine },
  { href: "/suppliers", label: "Suppliers", icon: UsersRound },
  { href: "/contracts", label: "Contracts", icon: FileText },
  { href: "/ai-audit", label: "AI audit", icon: ListChecks },
  { href: "/command-history", label: "Command history", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function WorkspaceSidebar({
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
  const activeIndex = workspaceNavigation.findIndex(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );

  const closeMobileMenu = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 pt-4 pb-5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="E2E PMS"
              render={
                <Link href="/dashboard" onClick={closeMobileMenu}>
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                    <Layers3 className="size-4" />
                  </span>
                  <span className="truncate font-semibold">E2E PMS</span>
                </Link>
              }
            />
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
            {workspaceNavigation.map(({ href, label, icon: Icon }, index) => {
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    isActive={index === activeIndex}
                    tooltip={label}
                    className="pms-nav-link data-[active=true]:bg-transparent"
                    render={
                      <Link
                        href={href}
                        aria-current={pathname === href ? "page" : undefined}
                        onClick={closeMobileMenu}
                      >
                        <Icon />
                        <span>{label}</span>
                      </Link>
                    }
                  />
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
                    .split(" ", 2)
                    .map((part) => part[0])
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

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
  Folder,
  Layers3,
  LayoutDashboard,
  ListTodo,
  LogOut,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, useTransition } from "react";

import { signOut } from "@/actions/auth";
import { projects } from "@/lib/task-filters";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
];

function WorkspaceSidebar({
  name,
  pathname,
}: {
  name: string;
  pathname: string;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const project = useSearchParams().get("project");
  const [signingOut, startSignOut] = useTransition();
  const isTasks = pathname === "/tasks";

  const closeMobileMenu = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="E2E PMS">
              <Link href="/dashboard" onClick={closeMobileMenu}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#125d52] text-white">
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
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu>
            {navigation.map(({ href, label, icon: Icon }) => {
              const active = pathname === href && !(isTasks && project);
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton asChild isActive={active} tooltip={label}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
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
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Projects</SidebarGroupLabel>
          <SidebarMenu>
            {projects.map((name) => {
              const active = isTasks && project === name;
              return (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton asChild isActive={active}>
                    <Link
                      href={{ pathname: "/tasks", query: { project: name } }}
                      aria-current={active ? "page" : undefined}
                      onClick={closeMobileMenu}
                    >
                      <Folder />
                      <span>{name}</span>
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

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <WorkspaceSidebar name={name} pathname={pathname} />
      <SidebarInset className="min-w-0 bg-[#f4f7f8]">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-white px-4 transition-[height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <SidebarTrigger />
          <Separator
            orientation="vertical"
            className="data-[orientation=vertical]:h-4"
          />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>Workspace</BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>
                  {pathname === "/tasks" ? "Tasks" : "Dashboard"}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        <div className="workspace-page mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

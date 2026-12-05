"use client";

import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { Skeleton } from "@workspace/ui/components/skeleton";
import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";
import { cn } from "@workspace/ui/lib/utils";

function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) {
  // Random-looking width between 50 to 90%, derived from useId so server and
  // client render identical widths (Math.random() would hydrate mismatched).
  const reactId = React.useId();
  const width = React.useMemo(() => {
    let hash = 0;
    for (const char of reactId) {
      hash = (hash * 31 + char.charCodeAt(0)) % 100;
    }
    return `${(hash % 40) + 50}%`;
  }, [reactId]);

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
      {...props}
    >
      {showIcon && (
        <Skeleton
          className="size-4 rounded-md"
          data-sidebar="menu-skeleton-icon"
        />
      )}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5",
        "group-data-[collapsible=icon]:hidden",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSubItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  );
}

function SidebarMenuSubButton({
  render: renderProp,
  size = "md",
  isActive = false,
  className,
  children,
  ...propsWithLegacy
}: useRender.ComponentProps<"a"> & {
  /** @deprecated Radix compat — Base UI uses `render`. */
  asChild?: boolean;
  size?: "sm" | "md";
  isActive?: boolean;
}) {
  const [asChild, props] = splitLegacyProp(propsWithLegacy, "asChild");
  const legacyChild = asChild && React.isValidElement(children) ? children : undefined;
  const render = renderProp ?? legacyChild;

  return useRender({
    defaultTagName: "a",
    render,
    props: {
      "data-slot": "sidebar-menu-sub-button",
      "data-sidebar": "menu-sub-button",
      "data-size": size,
      "data-active": isActive,
      className: cn(
        "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
        "data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground",
        size === "sm" && "text-xs",
        size === "md" && "text-sm",
        "group-data-[collapsible=icon]:hidden",
        className,
      ),
      ...(legacyChild || children === undefined ? {} : { children }),
      ...props,
    },
  });
}

export {
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
};

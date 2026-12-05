import { Menu as DropdownMenuPrimitive } from "@base-ui/react/menu";
import * as React from "react";

import { cn } from "@workspace/ui/lib/utils";

/**
 * Base UI's `GroupLabel` requires a group ancestor (it wires
 * `aria-labelledby` through group context), while the Radix label worked
 * standalone. Groups provide this flag so the label can render the proper
 * part; standalone labels fall back to a plain `div`.
 */
const DropdownMenuGroupScope = React.createContext(false);

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<"div"> & {
  inset?: boolean;
}) {
  const inGroup = React.useContext(DropdownMenuGroupScope);
  const classes = cn(
    "px-2 py-1.5 text-sm font-medium data-[inset]:pl-8",
    className,
  );
  const sharedProps = {
    "data-slot": "dropdown-menu-label",
    "data-inset": inset,
    className: classes,
    ...props,
  } as const;
  if (inGroup) {
    return <DropdownMenuPrimitive.GroupLabel {...sharedProps} />;
  }
  return <div {...sharedProps} />;
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { DropdownMenuGroupScope, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut };

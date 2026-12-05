"use client";

import { Select as AnimatedPrimitive } from "@animate-ui/react/primitives/base-ui/select";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import * as React from "react";

import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";
import { cn } from "@workspace/ui/lib/utils";

const AnimatedSelectContext = React.createContext(false);

type SelectValueOutput<
  Value,
  Multiple extends boolean | undefined,
> = Multiple extends true ? Value[] : Value;

/**
 * Radix compat — bivariant handler type so call sites typed with narrower
 * value unions (e.g. `(value: "asc" | "desc") => void`) keep compiling.
 */
type SelectValueChangeHandler<Value, Multiple extends boolean | undefined> = {
  bivarianceHack(
    value: SelectValueOutput<Value, Multiple>,
    eventDetails: SelectPrimitive.Root.ChangeEventDetails,
  ): void;
}["bivarianceHack"];

function Select<Value = string, Multiple extends boolean | undefined = false>({
  animated = false,
  onValueChange,
  ...props
}: Omit<SelectPrimitive.Root.Props<Value, Multiple>, "onValueChange"> & {
  animated?: boolean;
  onValueChange?: SelectValueChangeHandler<Value, Multiple>;
}) {
  const Root = animated ? AnimatedPrimitive.Root : SelectPrimitive.Root;
  return (
    <AnimatedSelectContext value={animated}>
      <Root
        data-slot="select"
        onValueChange={
          onValueChange
            ? (value, eventDetails) =>
                onValueChange(
                  value as SelectValueOutput<Value, Multiple>,
                  eventDetails,
                )
            : undefined
        }
        {...props}
      />
    </AnimatedSelectContext>
  );
}

function SelectGroup({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function MotionSelectValue(
  props: React.ComponentProps<typeof SelectPrimitive.Value>,
) {
  const Value = useShouldReduceMotion()
    ? SelectPrimitive.Value
    : AnimatedPrimitive.Value;
  return <Value {...props} />;
}

function SelectValue(
  props: React.ComponentProps<typeof SelectPrimitive.Value>,
) {
  const Value = React.use(AnimatedSelectContext)
    ? MotionSelectValue
    : SelectPrimitive.Value;
  return <Value data-slot="select-value" {...props} />;
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default";
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-fit items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={<ChevronDownIcon className="size-4 opacity-50" />}
      />
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  alignItemWithTrigger,
  ...propsWithLegacy
}: React.ComponentProps<typeof SelectPrimitive.Positioner> & {
  /** @deprecated Radix compat — Base UI uses `alignItemWithTrigger` on the positioner. */
  position?: "item-aligned" | "popper";
}) {
  const [position, props] = splitLegacyProp(propsWithLegacy, "position");
  const animated = React.use(AnimatedSelectContext);
  const Popup = animated ? AnimatedPrimitive.Popup : SelectPrimitive.Popup;
  return (
    <SelectPrimitive.Portal data-slot="select-portal">
      <SelectPrimitive.Positioner
        data-slot="select-positioner"
        className={animated ? "z-50" : undefined}
        alignItemWithTrigger={alignItemWithTrigger ?? position !== "popper"}
        {...props}
      >
        <Popup
          data-slot="select-content"
          className={cn(
            "relative z-50 max-h-(--available-height) min-w-[8rem] origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md",
            !animated &&
              "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-closed:animate-out data-closed:fill-mode-forwards data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
            position === "popper" &&
              "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
            className,
          )}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List
            data-slot="select-list"
            className={cn(
              "p-1",
              position === "popper" &&
                "h-(--anchor-height) w-full min-w-(--anchor-width) scroll-my-1",
            )}
          >
            {children}
          </SelectPrimitive.List>
          <SelectScrollDownButton />
        </Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.GroupLabel>) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn("px-2 py-1.5 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ref,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  const animated = React.use(AnimatedSelectContext);
  const Item = animated ? AnimatedPrimitive.Item : SelectPrimitive.Item;
  const Indicator = animated
    ? AnimatedPrimitive.ItemIndicator
    : SelectPrimitive.ItemIndicator;
  return (
    <Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      ref={(node) => {
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      {...props}
    >
      <span
        data-slot="select-item-indicator"
        className="absolute right-2 flex size-3.5 items-center justify-center"
      >
        <Indicator>
          <CheckIcon className="size-4" />
        </Indicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className,
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpArrow>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className,
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownArrow>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};

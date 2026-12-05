"use client";

import { Dialog as AnimatedPrimitive } from "@animate-ui/react/primitives/base-ui/dialog";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@workspace/ui/components/button";
import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";
import { cn } from "@workspace/ui/lib/utils";

const AnimatedDialogContext = React.createContext(false);

function Dialog({
  animated = false,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root> & { animated?: boolean }) {
  const Root = animated ? AnimatedPrimitive.Root : DialogPrimitive.Root;
  return (
    <AnimatedDialogContext value={animated}>
      <Root data-slot="dialog" {...props} />
    </AnimatedDialogContext>
  );
}

function DialogTrigger({
  children,
  ...propsWithLegacy
}: React.ComponentProps<typeof DialogPrimitive.Trigger> & {
  /** @deprecated Radix compat — Base UI uses `render`. */
  asChild?: boolean;
}) {
  const [asChild, props] = splitLegacyProp(propsWithLegacy, "asChild");
  if (asChild && React.isValidElement(children)) {
    return <DialogPrimitive.Trigger render={children} {...props} />;
  }
  return (
    <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props}>
      {children}
    </DialogPrimitive.Trigger>
  );
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  const Portal = React.use(AnimatedDialogContext)
    ? AnimatedPrimitive.Portal
    : DialogPrimitive.Portal;
  return <Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  children,
  ...propsWithLegacy
}: React.ComponentProps<typeof DialogPrimitive.Close> & {
  /** @deprecated Radix compat — Base UI uses `render`. */
  asChild?: boolean;
}) {
  const [asChild, props] = splitLegacyProp(propsWithLegacy, "asChild");
  if (asChild && React.isValidElement(children)) {
    return <DialogPrimitive.Close render={children} {...props} />;
  }
  return (
    <DialogPrimitive.Close data-slot="dialog-close" {...props}>
      {children}
    </DialogPrimitive.Close>
  );
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Backdrop>) {
  const animated = React.use(AnimatedDialogContext);
  const Backdrop = animated
    ? AnimatedPrimitive.Backdrop
    : DialogPrimitive.Backdrop;
  return (
    <Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-y-0 left-0 w-screen z-50 bg-black/50 backdrop-blur-sm",
        !animated &&
          "data-closed:animate-out data-closed:fill-mode-forwards data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ref,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Popup> & {
  showCloseButton?: boolean;
  ref?: React.Ref<HTMLDivElement>;
}) {
  const animated = React.use(AnimatedDialogContext);
  const Popup = animated ? AnimatedPrimitive.Popup : DialogPrimitive.Popup;
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <Popup
        ref={ref}
        data-slot="dialog-content"
        className={cn(
          "fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg outline-none sm:max-w-lg",
          !animated &&
            "duration-200 data-closed:animate-out data-closed:fill-mode-forwards data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};

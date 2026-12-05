import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";
import { cn } from "@workspace/ui/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  children,
  ...propsWithLegacy
}: React.ComponentProps<typeof ButtonPrimitive> &
  VariantProps<typeof buttonVariants> & {
    /** @deprecated Radix compat — Base UI uses `render`. */
    asChild?: boolean;
  }) {
  const [asChild, props] = splitLegacyProp(propsWithLegacy, "asChild");
  const buttonProps = {
    "data-slot": "button",
    "data-variant": variant,
    "data-size": size,
    className: cn(buttonVariants({ variant, size, className })),
    ...props,
  } as React.ComponentProps<typeof ButtonPrimitive>;

  if (asChild && React.isValidElement(children)) {
    const childType = children.type;
    const childProps = children.props as { href?: unknown };
    const isNativeButtonChild = childType === "button";
    const isNonButtonElementChild =
      typeof childType === "string" && !isNativeButtonChild;
    // Function components may render either — Base UI defaults to true and
    // validates against the runtime DOM element. A child that receives an
    // `href` prop (next/link, custom link wrappers) renders an anchor, not a
    // native button. An explicitly passed nativeButton always wins.
    const isLinkLikeChild =
      typeof childType === "function" && childProps.href !== undefined;
    const nativeButton =
      buttonProps.nativeButton ??
      (isNonButtonElementChild || isLinkLikeChild ? false : undefined);
    return (
      <ButtonPrimitive
        {...buttonProps}
        render={children}
        nativeButton={nativeButton}
      />
    );
  }
  return <ButtonPrimitive {...buttonProps}>{children}</ButtonPrimitive>;
}

export { Button, buttonVariants };

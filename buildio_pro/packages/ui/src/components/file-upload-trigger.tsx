"use client";

import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import {
  TRIGGER_NAME,
  useFileUploadContext,
} from "@workspace/ui/components/file-upload-context";
import { useAsRef } from "@workspace/ui/hooks/use-as-ref";
import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";

interface FileUploadTriggerProps extends useRender.ComponentProps<"button"> {
  /** @deprecated Radix compat — Base UI uses `render`. */
  asChild?: boolean;
}

function FileUploadTrigger(props: FileUploadTriggerProps) {
  const [asChild, propsWithoutAsChild] = splitLegacyProp(props, "asChild");
  const { children, render: renderProp, onClick: onClickProp, ...triggerProps } = propsWithoutAsChild;

  const context = useFileUploadContext(TRIGGER_NAME);

  const propsRef = useAsRef({
    onClick: onClickProp,
  });

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      propsRef.current.onClick?.(event);

      if (event.defaultPrevented) return;

      context.inputRef.current?.click();
    },
    [context.inputRef, propsRef],
  );

  const isChildRender = asChild && React.isValidElement(children);

  return useRender({
    render: renderProp ?? (isChildRender ? children : <button data-slot="file-upload-trigger" />),
    props: {
      type: "button",
      "aria-controls": context.inputId,
      "data-disabled": context.disabled ? "" : undefined,
      ...(isChildRender || children === undefined ? {} : { children }),
      ...triggerProps,
      disabled: context.disabled,
      onClick,
    },
  });
}

export { FileUploadTrigger };

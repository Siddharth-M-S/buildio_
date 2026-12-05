"use client";

import { useRender } from "@base-ui/react/use-render";
import {
  SortableContext,
  type SortableContextProps,
} from "@dnd-kit/sortable";
import * as React from "react";

import {
  CONTENT_NAME,
  SortableContentContext,
  useSortableContext,
} from "@workspace/ui/components/sortable-context";
import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";

interface SortableContentProps extends useRender.ComponentProps<"div"> {
  strategy?: SortableContextProps["strategy"];
  /** @deprecated Radix compat — Base UI uses `render`. */
  asChild?: boolean;
  withoutSlot?: boolean;
}

function SortableContent(props: SortableContentProps) {
  const [asChild, propsWithoutAsChild] = splitLegacyProp(props, "asChild");
  const {
    strategy: strategyProp,
    withoutSlot,
    children, render: renderProp,
    ref,
    ...contentProps
  } = propsWithoutAsChild;

  const context = useSortableContext(CONTENT_NAME);

  const isSlot = asChild && React.isValidElement(children);

  const element = useRender({
    render: renderProp ?? (isSlot ? children : <div data-slot="sortable-content" />),
    ref,
    props: {
      "data-slot": "sortable-content",
      ...contentProps,
      ...(isSlot || children === undefined ? {} : { children }),
    },
  });

  return (
    <SortableContentContext.Provider value={true}>
      <SortableContext
        items={context.items}
        strategy={strategyProp ?? context.strategy}
      >
        {withoutSlot ? children : element}
      </SortableContext>
    </SortableContentContext.Provider>
  );
}

export { SortableContent };

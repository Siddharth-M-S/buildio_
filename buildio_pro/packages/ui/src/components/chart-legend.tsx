"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";

import { getPayloadConfigFromPayload, useChart } from "@workspace/ui/components/chart-context";
import { splitLegacyProp } from "@workspace/ui/lib/split-legacy-prop";
import { cn } from "@workspace/ui/lib/utils";

export const ChartLegend = RechartsPrimitive.Legend;

export function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  position,
  nameKey,
  ...legacyProps
}: React.ComponentProps<"div"> & {
  hideIcon?: boolean;
  nameKey?: string;
} & RechartsPrimitive.DefaultLegendContentProps & Pick<RechartsPrimitive.LegendProps, "position">) {
  const [verticalAlign] = splitLegacyProp(legacyProps, "verticalAlign");
  const isTop = position === undefined ? verticalAlign === "top" : position === "top";
  const { config } = useChart();

  if (!payload?.length) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center gap-4",
        isTop ? "pb-3" : "pt-3",
        className,
      )}
    >
      {payload
        .filter((item) => item.type !== "none")
        .map((item, index) => {
          const key = `${nameKey ?? item.dataKey ?? "value"}`;
          const itemConfig = getPayloadConfigFromPayload(config, item, key);

          return (
            <div
              key={index}
              className={cn(
                "flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground",
              )}
            >
              {itemConfig?.icon && !hideIcon ? (
                <itemConfig.icon />
              ) : (
                <div
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{
                    backgroundColor: item.color,
                  }}
                />
              )}
              {itemConfig?.label}
            </div>
          );
        })}
    </div>
  );
}

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";

import type { WorkspaceFilter } from "@/lib/workspace-filters";

export function WorkspaceFilterFields({
  filters,
  values,
}: {
  filters: readonly WorkspaceFilter[];
  values: Record<string, string | undefined>;
}) {
  return filters.map((filter) => {
    const id = `workspace-filter-${filter.name}`;
    const value = values[filter.name] ?? "";
    if ("placeholder" in filter) {
      return (
        <label key={id} htmlFor={id}>
          {filter.label}
          <input
            id={id}
            name={filter.name}
            type="search"
            defaultValue={value}
            placeholder={filter.placeholder}
          />
        </label>
      );
    }

    const items = [{ value: "", label: filter.all }, ...filter.options];
    return (
      <label key={id} htmlFor={id}>
        {filter.label}
        <Select animated name={filter.name} defaultValue={value} items={items}>
          <SelectTrigger
            id={id}
            className="max-w-full bg-background text-foreground"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
    );
  });
}

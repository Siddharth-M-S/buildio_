import { OptionPicker } from "@/components/molecules/option-picker";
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

    return (
      <label key={id} htmlFor={id}>
        {filter.label}
        <OptionPicker
          id={id}
          label={filter.label}
          name={filter.name}
          defaultValue={value}
          items={[{ value: "", label: filter.all }, ...filter.options]}
          className="w-full"
        />
      </label>
    );
  });
}

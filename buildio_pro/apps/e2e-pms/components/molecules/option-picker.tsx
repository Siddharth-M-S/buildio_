"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@workspace/ui/components/combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { cn } from "@workspace/ui/lib/utils";

type Option = { value: string; label: string };

export function OptionPicker({
  id,
  label,
  items,
  name,
  value,
  defaultValue,
  onValueChange,
  disabled,
  size,
  className,
  ariaDescribedBy,
}: {
  id?: string;
  label: string;
  items: readonly Option[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  size?: "sm" | "default";
  className?: string;
  ariaDescribedBy?: string;
}) {
  const triggerClass = cn(
    "max-w-full justify-between bg-background font-normal text-foreground max-sm:min-h-11",
    className,
  );
  const searchLabel = `Search ${label.toLowerCase()}`;

  if (items.length > 6) {
    const findOption = (key: string | undefined) =>
      items.find((item) => item.value === key) ?? null;

    return (
      <Combobox
        items={items}
        name={name}
        value={value === undefined ? undefined : findOption(value)}
        defaultValue={findOption(defaultValue)}
        disabled={disabled}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(item, selected) => item.value === selected.value}
        onValueChange={(item) => onValueChange?.(item?.value ?? "")}
      >
        <ComboboxTrigger
          id={id}
          aria-label={label}
          aria-describedby={ariaDescribedBy}
          render={<Button type="button" variant="outline" size={size} />}
          className={triggerClass}
        >
          <span className="truncate">
            <ComboboxValue />
          </span>
        </ComboboxTrigger>
        <ComboboxContent className="min-w-(--anchor-width)">
          <ComboboxInput
            aria-label={searchLabel}
            placeholder={`${searchLabel}…`}
            showTrigger={false}
          />
          <ComboboxEmpty>No options found.</ComboboxEmpty>
          <ComboboxList>
            {(item: Option) => (
              <ComboboxItem
                key={item.value}
                value={item}
                className="max-sm:min-h-11"
              >
                {item.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    );
  }

  return (
    <Select
      animated
      items={items}
      name={name}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onValueChange={(next) => onValueChange?.(next ?? "")}
    >
      <SelectTrigger
        id={id}
        aria-label={label}
        aria-describedby={ariaDescribedBy}
        size={size}
        className={triggerClass}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        className="min-w-(--anchor-width)"
      >
        {items.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            className="max-sm:min-h-11"
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

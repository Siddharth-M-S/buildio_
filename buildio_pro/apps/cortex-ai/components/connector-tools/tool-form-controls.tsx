import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select";
import { Trash2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

export function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function TextField({
  label,
  ...props
}: ComponentProps<typeof Input> & { label: string }) {
  return (
    <FormField label={label}>
      <Input {...props} />
    </FormField>
  );
}

export function Choice({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  const missing = value && !options.some((option) => option.value === value);
  return (
    <FormField label={label}>
      <NativeSelect
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder && (
          <NativeSelectOption value="">{placeholder}</NativeSelectOption>
        )}
        {missing && (
          <NativeSelectOption value={value} disabled>
            {value} (unavailable)
          </NativeSelectOption>
        )}
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </FormField>
  );
}

export function RemoveControl({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={onClick}
      aria-label={label}
    >
      <Trash2 />
    </Button>
  );
}

export const columnOptions = (columns: { name: string; type: string }[]) =>
  columns.map(({ name, type }) => ({
    value: name,
    label: `${name} (${type})`,
  }));

"use client";

import { Label, ListBox, Select } from "@heroui/react";
import { cn } from "@/lib/utils";

export type SelectOption = {
  value: string;
  label: string;
};

export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  className,
  error,
  isRequired,
  isDisabled,
  id,
}: {
  label?: string;
  value: string | null;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  error?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
  id?: string;
}) {
  return (
    <Select
      className={cn("w-full", className)}
      placeholder={placeholder}
      value={value}
      onChange={(key) => {
        if (key !== null) onChange(String(key));
      }}
      isInvalid={!!error}
      isRequired={isRequired}
      isDisabled={isDisabled}
      fullWidth
      id={id}
    >
      {label && <Label>{label}</Label>}
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      {error && <p className="px-1 text-[11px] text-danger">{error}</p>}
      <Select.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item
              key={option.value}
              id={option.value}
              textValue={option.label}
            >
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

"use client";

import * as React from "react";
import { CheckIcon, ChevronsUpDown } from "lucide-react";
import * as RPNInput from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import { Button } from "./button";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "./command";
import { Input } from "./input";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { ScrollArea } from "./scroll-area";
import { cn } from "./cn";

type PhoneInputProps = Omit<React.ComponentProps<"input">, "onChange" | "value" | "ref"> &
  Omit<RPNInput.Props<typeof RPNInput.default>, "onChange"> & {
    onChange?: (value: RPNInput.Value) => void;
  };

const PhoneInput: React.ForwardRefExoticComponent<PhoneInputProps> = React.forwardRef<
  React.ElementRef<typeof RPNInput.default>,
  PhoneInputProps
>(({ className, onChange, ...props }, ref) => (
  <RPNInput.default
    ref={ref}
    className={cn("flex", className)}
    flagComponent={FlagComponent}
    countrySelectComponent={CountrySelect}
    inputComponent={InputComponent}
    smartCaret={false}
    limitMaxLength
    onChange={(value) => onChange?.(value || ("" as RPNInput.Value))}
    {...props}
  />
));
PhoneInput.displayName = "PhoneInput";

const InputComponent = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => (
    <Input className={cn("rounded-e-md rounded-s-none", className)} {...props} ref={ref} />
  ),
);
InputComponent.displayName = "InputComponent";

type CountrySelectOption = { label: string; value: RPNInput.Country };

type CountrySelectProps = {
  disabled?: boolean;
  value: RPNInput.Country;
  onChange: (value: RPNInput.Country) => void;
  options: CountrySelectOption[];
};

// What people type for these, and the main country of a shared dial code.
const MEANT: Record<string, string> = { uk: "GB", usa: "US", "1": "US", "44": "GB", "7": "RU", "61": "AU" }

// Best match first, because Enter takes the first row: name, ISO or dial code, initials ("uae"), part of the name.
function searchCountries(options: CountrySelectOption[], query: string) {
  const countries = options.filter((x) => x.value)
  const q = query.trim().toLowerCase().replace(/^\+/, "")
  if (!q) return countries
  const rank = ({ label, value }: CountrySelectOption) => {
    const name = label.toLowerCase()
    const dial = String(RPNInput.getCountryCallingCode(value))
    const words = name.split(/[\s()-]+/).filter(Boolean)
    if (MEANT[q] === value) return -1
    if (name.startsWith(q)) return 0
    if (value.toLowerCase() === q || dial === q) return 1
    if (words.map((w) => w[0]).join("").startsWith(q)) return 2
    if (name.includes(q)) return 3
    return dial.startsWith(q) ? 4 : null
  }
  return countries
    .flatMap((option) => {
      const score = rank(option)
      return score === null ? [] : [{ option, score }]
    })
    .sort((a, b) => a.score - b.score)
    .map((m) => m.option)
}

function CountrySelect({ disabled, value, onChange, options }: CountrySelectProps) {
  const [query, setQuery] = React.useState("")
  return (
    // This component outlives the popover, so the search is cleared by hand.
    <Popover onOpenChange={(open) => !open && setQuery("")}>
      <PopoverTrigger
        disabled={disabled}
        render={<Button type="button" variant="outline" className="flex gap-1 rounded-e-none rounded-s-md px-3" />}
      >
        <FlagComponent country={value} countryName={value} />
        <ChevronsUpDown className={cn("-mr-2 size-4 opacity-50", disabled ? "hidden" : "opacity-100")} />
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Search country..." value={query} onValueChange={setQuery} />
          <CommandEmpty>No country found.</CommandEmpty>
          <CommandList>
            <ScrollArea className="h-72">
              <CommandGroup>
                {searchCountries(options, query)
                  .map((option) => (
                    <CommandItem
                      key={option.value}
                      value={`${option.label} +${RPNInput.getCountryCallingCode(option.value)}`}
                      className="gap-2"
                      onSelect={() => onChange(option.value)}
                    >
                      <FlagComponent country={option.value} countryName={option.label} />
                      <span className="flex-1 text-sm">{option.label}</span>
                      <span className="text-sm text-foreground/50">
                        {`+${RPNInput.getCountryCallingCode(option.value)}`}
                      </span>
                      <CheckIcon
                        className={cn("ml-auto size-4", option.value === value ? "opacity-100" : "opacity-0")}
                      />
                    </CommandItem>
                  ))}
              </CommandGroup>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function FlagComponent({ country, countryName }: RPNInput.FlagProps) {
  const Flag = flags[country];
  return (
    <span className="flex h-4 w-6 overflow-hidden rounded-sm bg-foreground/20">
      {Flag && <Flag title={countryName} />}
    </span>
  );
}

export { PhoneInput };
export { isValidPhoneNumber as isValidPhone } from "react-phone-number-input";

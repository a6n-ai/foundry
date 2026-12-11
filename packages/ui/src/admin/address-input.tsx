"use client"

import { AlertCircleIcon, Loader2Icon, SearchIcon } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"

import { Button } from "../button"
import { cn } from "../cn"
import { Input } from "../input"
import { Label } from "../label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../select"
import { useIsomorphicLayoutEffect } from "../use-isomorphic-layout-effect"

export interface AddressValue {
  country: string
  line1: string
  line2?: string
  city?: string
  state?: string
  postalCode?: string
}

export type AddressErrors = Partial<Record<keyof AddressValue, string>>

export interface AddressSuggestion {
  id: string
  label: string
  description?: string
  address?: Partial<AddressValue>
}

export interface AddressProvider {
  search: (query: string, country?: string) => Promise<AddressSuggestion[]>
  getDetails?: (id: string) => Promise<Partial<AddressValue>>
}

export interface AddressInputProps {
  value?: Partial<AddressValue>
  defaultValue?: Partial<AddressValue>
  onChange?: (value: Partial<AddressValue>) => void
  provider?: AddressProvider
  countries?: string[]
  errors?: AddressErrors
  disabled?: boolean
  className?: string
  id?: string
}

interface CountrySpec {
  name: string
  cityLabel: string
  stateLabel: string
  stateRequired: boolean
  postalLabel: string
  postalRequired: boolean
}

const COUNTRY_SPECS: Record<string, CountrySpec> = {
  US: { name: "United States", cityLabel: "City", stateLabel: "State", stateRequired: true, postalLabel: "ZIP code", postalRequired: true },
  CA: { name: "Canada", cityLabel: "City", stateLabel: "Province", stateRequired: true, postalLabel: "Postal code", postalRequired: true },
  AU: { name: "Australia", cityLabel: "Suburb", stateLabel: "State / Territory", stateRequired: true, postalLabel: "Postcode", postalRequired: true },
  DE: { name: "Germany", cityLabel: "City", stateLabel: "State", stateRequired: false, postalLabel: "Postal code", postalRequired: true },
  HK: { name: "Hong Kong", cityLabel: "District", stateLabel: "Region", stateRequired: false, postalLabel: "", postalRequired: false },
  AE: { name: "United Arab Emirates", cityLabel: "City", stateLabel: "Emirate", stateRequired: true, postalLabel: "", postalRequired: false },
  GB: { name: "United Kingdom", cityLabel: "Town / City", stateLabel: "County", stateRequired: false, postalLabel: "Postcode", postalRequired: true },
}

const DEFAULT_COUNTRIES = ["US", "CA", "AU", "DE", "HK", "AE", "GB"]

function getCountrySpec(code: string): CountrySpec {
  return (
    COUNTRY_SPECS[code.toUpperCase()] ?? {
      name: code.toUpperCase(),
      cityLabel: "City",
      stateLabel: "State / Region",
      stateRequired: false,
      postalLabel: "Postal code",
      postalRequired: true,
    }
  )
}

export function getAddressErrors(address: Partial<AddressValue> = {}): AddressErrors {
  const errors: AddressErrors = {}
  const country = address.country?.trim()
  if (!country) {
    errors.country = "Country is required"
  }
  const spec = getCountrySpec(country || "US")
  if (!address.line1?.trim()) {
    errors.line1 = "Street address is required"
  }
  if (!address.city?.trim()) {
    errors.city = `${spec.cityLabel} is required`
  }
  if (spec.stateRequired && !address.state?.trim()) {
    errors.state = `${spec.stateLabel} is required`
  }
  if (spec.postalRequired && !address.postalCode?.trim()) {
    errors.postalCode = `${spec.postalLabel} is required`
  }
  return errors
}

function hasFieldErrors(errors?: AddressErrors): boolean {
  return Boolean(errors && Object.values(errors).some(Boolean))
}

export function AddressInput({
  value,
  defaultValue,
  onChange,
  provider,
  countries = DEFAULT_COUNTRIES,
  errors,
  disabled = false,
  className,
  id,
}: AddressInputProps) {
  const generatedId = useId()
  const baseId = id ?? generatedId
  const [internal, setInternal] = useState<Partial<AddressValue>>(() => ({
    country: "US",
    ...defaultValue,
  }))
  const current = value ?? internal
  const country = current.country || countries[0] || "US"
  const spec = getCountrySpec(country)

  const [manualOpen, setManualOpen] = useState(() => Boolean(!provider || current.line1 || current.city || hasFieldErrors(errors)))
  const [query, setQuery] = useState("")
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [searching, setSearching] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const searchReqId = useRef(0)
  const pickedQuery = useRef<string | null>(null)

  const countryOptions = countries.includes(country) ? countries : [country, ...countries]
  const showManualFields = !provider || manualOpen || Boolean(current.line1) || hasFieldErrors(errors)

  function commit(next: Partial<AddressValue>) {
    if (value === undefined) {
      setInternal(next)
    }
    onChange?.(next)
  }

  function updateField(field: keyof AddressValue, fieldValue: string) {
    commit({ ...current, country, [field]: fieldValue })
  }

  // What a lookup merges into once it resolves: the value and onChange of that moment, not of the click.
  const latest = useRef({ current, country, commit })
  useIsomorphicLayoutEffect(() => {
    latest.current = { current, country, commit }
  })

  useEffect(() => {
    if (!provider) return
    const trimmed = query.trim()
    if (!trimmed) {
      searchReqId.current += 1
      setSuggestions([])
      setSearching(false)
      setListOpen(false)
      setActiveIndex(-1)
      return
    }

    // The query now holds the picked label; searching it would reopen the list.
    if (query === pickedQuery.current) return

    const reqId = ++searchReqId.current
    setSearching(true)
    setLookupError(null)
    let cancelled = false

    const timer = setTimeout(() => {
      void provider
        .search(trimmed, country)
        .then((results) => {
          if (cancelled || reqId !== searchReqId.current) return
          setSuggestions(results)
          setListOpen(true)
          setActiveIndex(results.length > 0 ? 0 : -1)
        })
        .catch(() => {
          if (cancelled || reqId !== searchReqId.current) return
          setSuggestions([])
          setListOpen(false)
          setLookupError("Address lookup unavailable. Enter your address manually.")
          setManualOpen(true)
        })
        .finally(() => {
          if (cancelled || reqId !== searchReqId.current) return
          setSearching(false)
        })
    }, 120)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, country, provider])

  async function selectSuggestion(suggestion: AddressSuggestion) {
    setListOpen(false)
    pickedQuery.current = suggestion.label
    searchReqId.current += 1
    setSearching(false)
    setQuery(suggestion.label)
    setLookupError(null)
    setManualOpen(true)

    if (provider?.getDetails) {
      setResolving(true)
      try {
        const details = await provider.getDetails(suggestion.id)
        const now = latest.current
        now.commit({ ...now.current, country: now.country, ...suggestion.address, ...details })
      } catch {
        setLookupError("Address details unavailable. Please complete the fields manually.")
      } finally {
        setResolving(false)
      }
      return
    }

    if (suggestion.address) {
      commit({ ...current, country, ...suggestion.address })
    } else {
      commit({ ...current, country, line1: suggestion.label })
    }
  }

  const listboxId = `${baseId}-suggestions`

  return (
    <div data-slot="address-input" className={cn("grid min-w-0 gap-3", className)}>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${baseId}-country`}>Country</Label>
        <Select
          value={country}
          onValueChange={(next) => {
            if (!next) return
            commit({ ...current, country: next })
          }}
          disabled={disabled}
        >
          <SelectTrigger id={`${baseId}-country`} aria-label="Country" className="w-full" aria-invalid={Boolean(errors?.country)}>
            <SelectValue>{spec.name}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {countryOptions.map((code) => (
              <SelectItem key={code} value={code}>
                {getCountrySpec(code).name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors?.country ? (
          <p role="alert" className="text-xs text-destructive">
            {errors.country}
          </p>
        ) : null}
      </div>

      {provider ? (
        <div className="relative grid min-w-0 gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={`${baseId}-search`}>Search address</Label>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-xs text-muted-foreground"
              disabled={disabled}
              onClick={() => setManualOpen((prev) => !prev)}
            >
              {showManualFields ? "Hide manual fields" : "Enter manually"}
            </Button>
          </div>
          <div className="relative flex items-center">
            <SearchIcon className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id={`${baseId}-search`}
              role="combobox"
              aria-expanded={listOpen}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={listOpen && activeIndex >= 0 ? `${baseId}-opt-${activeIndex}` : undefined}
              placeholder="Search for an address..."
              value={query}
              disabled={disabled}
              className="pl-8 pr-8"
              onChange={(e) => {
                pickedQuery.current = null
                setQuery(e.target.value)
              }}
              onFocus={() => {
                if (suggestions.length > 0) setListOpen(true)
              }}
              onKeyDown={(e) => {
                if (!listOpen || suggestions.length === 0) return
                if (e.key === "ArrowDown") {
                  e.preventDefault()
                  setActiveIndex((i) => (i + 1) % suggestions.length)
                } else if (e.key === "ArrowUp") {
                  e.preventDefault()
                  setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
                } else if (e.key === "Enter" && activeIndex >= 0) {
                  e.preventDefault()
                  void selectSuggestion(suggestions[activeIndex])
                } else if (e.key === "Escape") {
                  e.preventDefault()
                  setListOpen(false)
                }
              }}
            />
            {searching || resolving ? (
              <Loader2Icon className="pointer-events-none absolute right-2.5 size-4 animate-spin text-muted-foreground" aria-hidden="true" />
            ) : null}
          </div>

          {listOpen ? (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Address suggestions"
              className="z-20 max-h-56 overflow-y-auto rounded-(--ui-radius-popup) border border-border bg-popover p-1 text-popover-foreground shadow-(--ui-shadow-popup)"
            >
              {suggestions.length === 0 ? (
                <p className="px-2 py-1.5 text-xs text-muted-foreground">No suggestions</p>
              ) : (
                suggestions.map((item, idx) => (
                  <button
                    key={item.id}
                    id={`${baseId}-opt-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={cn(
                      "flex w-full min-w-0 flex-col items-start rounded-(--ui-menu-item-radius) px-2 py-1.5 text-left text-sm outline-none",
                      idx === activeIndex ? "bg-muted text-foreground" : "hover:bg-muted/60"
                    )}
                    onClick={() => void selectSuggestion(item)}
                  >
                    <span className="w-full truncate font-medium">{item.label}</span>
                    {item.description ? <span className="w-full truncate text-xs text-muted-foreground">{item.description}</span> : null}
                  </button>
                ))
              )}
            </div>
          ) : null}

          {lookupError ? (
            <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
              <AlertCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{lookupError}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      {showManualFields ? (
        <div className="grid min-w-0 gap-3">
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={`${baseId}-line1`}>Street address</Label>
            <Input
              id={`${baseId}-line1`}
              value={current.line1 ?? ""}
              disabled={disabled}
              aria-invalid={Boolean(errors?.line1)}
              aria-describedby={errors?.line1 ? `${baseId}-line1-error` : undefined}
              onChange={(e) => updateField("line1", e.target.value)}
            />
            {errors?.line1 ? (
              <p id={`${baseId}-line1-error`} role="alert" className="text-xs text-destructive">
                {errors.line1}
              </p>
            ) : null}
          </div>

          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={`${baseId}-line2`}>Apartment, suite, etc. (optional)</Label>
            <Input
              id={`${baseId}-line2`}
              value={current.line2 ?? ""}
              disabled={disabled}
              onChange={(e) => updateField("line2", e.target.value)}
            />
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor={`${baseId}-city`}>{spec.cityLabel}</Label>
              <Input
                id={`${baseId}-city`}
                value={current.city ?? ""}
                disabled={disabled}
                aria-invalid={Boolean(errors?.city)}
                aria-describedby={errors?.city ? `${baseId}-city-error` : undefined}
                onChange={(e) => updateField("city", e.target.value)}
              />
              {errors?.city ? (
                <p id={`${baseId}-city-error`} role="alert" className="text-xs text-destructive">
                  {errors.city}
                </p>
              ) : null}
            </div>

            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor={`${baseId}-state`}>{spec.stateLabel}</Label>
              <Input
                id={`${baseId}-state`}
                value={current.state ?? ""}
                disabled={disabled}
                aria-invalid={Boolean(errors?.state)}
                aria-describedby={errors?.state ? `${baseId}-state-error` : undefined}
                onChange={(e) => updateField("state", e.target.value)}
              />
              {errors?.state ? (
                <p id={`${baseId}-state-error`} role="alert" className="text-xs text-destructive">
                  {errors.state}
                </p>
              ) : null}
            </div>
          </div>

          {spec.postalLabel ? (
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor={`${baseId}-postal`}>{spec.postalLabel}</Label>
              <Input
                id={`${baseId}-postal`}
                value={current.postalCode ?? ""}
                disabled={disabled}
                aria-invalid={Boolean(errors?.postalCode)}
                aria-describedby={errors?.postalCode ? `${baseId}-postal-error` : undefined}
                onChange={(e) => updateField("postalCode", e.target.value)}
              />
              {errors?.postalCode ? (
                <p id={`${baseId}-postal-error`} role="alert" className="text-xs text-destructive">
                  {errors.postalCode}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

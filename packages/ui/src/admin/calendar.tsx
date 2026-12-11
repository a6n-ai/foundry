"use client"

import * as React from "react"
import { CalendarIcon, XIcon } from "lucide-react"
import { Calendar as BaseCalendar, type CalendarProps as BaseCalendarProps } from "../calendar"
import { cn } from "../cn"
import { Popover, PopoverContent, PopoverTrigger } from "../popover"
import { Button } from "./button"

export type DateValue = Date | string | number

export type RangeValue<T = DateValue> = {
  start: T
  end: T
}

export type CalendarPreset = {
  text: string
  start: DateValue
  end: DateValue
}

function toDate(value: DateValue | undefined): Date | undefined {
  if (value === undefined) return undefined
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`)
  }
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? undefined : d
}

function toIsoDate(value: DateValue | undefined): string | undefined {
  const d = toDate(value)
  if (!d) return undefined
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function formatRange(range: RangeValue<DateValue> | undefined, timeZone?: string): string | undefined {
  if (!range) return undefined
  const start = toDate(range.start)
  const end = toDate(range.end)
  if (!start || !end) return undefined
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(timeZone ? { timeZone } : {}),
  })
  return `${fmt.format(start)} – ${fmt.format(end)}`
}

function isRangeValue(v: unknown): v is RangeValue<DateValue> {
  return typeof v === "object" && v !== null && "start" in v && "end" in v
}

export type CalendarPresetsProps = {
  presets: Record<string, CalendarPreset>
  activeKey?: string
  stacked?: boolean
  onSelect: (key: string, preset: CalendarPreset) => void
  className?: string
}

export function CalendarPresets({
  presets,
  activeKey,
  stacked = false,
  onSelect,
  className,
}: CalendarPresetsProps) {
  return (
    <div
      data-slot="calendar-presets"
      className={cn(
        "flex gap-1",
        stacked ? "flex-row flex-wrap border-b border-border pb-2" : "flex-col border-r border-border pr-2",
        className
      )}
    >
      {Object.entries(presets).map(([key, preset]) => (
        <Button
          key={key}
          variant={activeKey === key ? "default" : "tertiary"}
          onClick={() => onSelect(key, preset)}
          className="justify-start text-left"
        >
          {preset.text}
        </Button>
      ))}
    </div>
  )
}

export type CalendarProps = {
  value?: RangeValue<DateValue> | null
  defaultValue?: RangeValue<DateValue> | null
  onChange?: (value: RangeValue<Date> | undefined) => void
  minValue?: DateValue
  maxValue?: DateValue
  allowClear?: boolean
  presets?: Record<string, CalendarPreset>
  presetIndex?: number
  compact?: boolean
  stacked?: boolean
  horizontalLayout?: boolean
  showTimeInput?: boolean
  popoverAlignment?: "start" | "center" | "end"
  pinnedTimezone?: string
  size?: "small" | "medium"
  inline?: boolean
  placeholder?: string
  className?: string
  "aria-label"?: string
}

function CalendarRoot({
  value,
  defaultValue,
  onChange,
  minValue,
  maxValue,
  allowClear = false,
  presets,
  presetIndex,
  compact = false,
  stacked = false,
  horizontalLayout = false,
  showTimeInput: _showTimeInput,
  popoverAlignment = "start",
  pinnedTimezone,
  size = "medium",
  inline = false,
  placeholder = "Select Date Range",
  className,
  "aria-label": ariaLabel,
}: CalendarProps) {
  const initialPreset = React.useMemo(() => {
    if (!presets || presetIndex === undefined) return undefined
    const entries = Object.entries(presets)
    const entry = entries[presetIndex]
    return entry ? { key: entry[0], range: { start: entry[1].start, end: entry[1].end } } : undefined
  }, [presets, presetIndex])

  const [innerValue, setInnerValue] = React.useState<RangeValue<DateValue> | undefined>(
    () => (value ?? defaultValue ?? initialPreset?.range) || undefined
  )
  const [activePresetKey, setActivePresetKey] = React.useState<string | undefined>(initialPreset?.key)
  const [open, setOpen] = React.useState(false)

  const currentRange = value !== undefined ? value ?? undefined : innerValue
  const selectedTuple = React.useMemo<[string, string] | null>(() => {
    if (!currentRange || !isRangeValue(currentRange)) return null
    const s = toIsoDate(currentRange.start)
    const e = toIsoDate(currentRange.end)
    return s && e ? [s, e] : null
  }, [currentRange])

  const minIso = toIsoDate(minValue)
  const maxIso = toIsoDate(maxValue)
  const unavailable: BaseCalendarProps["unavailable"] = React.useMemo(() => {
    const bounds: Array<{ before: string } | { after: string }> = []
    if (minIso) bounds.push({ before: minIso })
    if (maxIso) bounds.push({ after: maxIso })
    return bounds.length > 0 ? bounds : undefined
  }, [minIso, maxIso])

  function emitRange(next: RangeValue<Date> | undefined, presetKey?: string) {
    if (value === undefined) setInnerValue(next)
    setActivePresetKey(presetKey)
    onChange?.(next)
  }

  function handleSdkChange(next: string | readonly string[] | null) {
    if (!Array.isArray(next)) {
      emitRange(undefined)
      return
    }
    const start = toDate(next[0])
    const end = toDate(next[1])
    if (!start || !end) return
    emitRange({ start, end })
  }

  const label = formatRange(currentRange, pinnedTimezone)
  const announcement = label ? `From ${label.replace(" – ", " to ")}` : ""

  const body = (
    <div
      className={cn(
        "flex gap-3",
        stacked || compact ? "flex-col" : horizontalLayout ? "flex-row items-start" : "flex-col sm:flex-row"
      )}
    >
      {presets ? (
        <CalendarPresets
          presets={presets}
          activeKey={activePresetKey}
          stacked={stacked || compact}
          onSelect={(key, preset) => {
            const start = toDate(preset.start)
            const end = toDate(preset.end)
            if (start && end) emitRange({ start, end }, key)
          }}
        />
      ) : null}
      <div className="flex flex-col gap-2">
        <BaseCalendar
          mode="range"
          months={horizontalLayout && !compact ? 2 : 1}
          value={selectedTuple}
          defaultMonth={selectedTuple?.[0]?.slice(0, 7) ?? minIso?.slice(0, 7)}
          unavailable={unavailable}
          onValueChange={handleSdkChange}
          className="p-0"
        />
        {pinnedTimezone || (allowClear && currentRange) ? (
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            {pinnedTimezone ? (
              <span className="truncate text-xs text-muted-foreground" data-slot="calendar-timezone">
                {pinnedTimezone}
              </span>
            ) : (
              <span />
            )}
            {allowClear && currentRange ? (
              <Button
                variant="tertiary"
                prefix={<XIcon className="size-3.5" />}
                onClick={() => emitRange(undefined)}
              >
                Clear
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  )

  if (inline) {
    return (
      <div className={cn("w-fit rounded-(--ui-radius-card) border border-border bg-card p-3", className)}>
        {body}
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="secondary"
            size={size}
            aria-label={ariaLabel ?? (label ? `Date range: ${label}` : placeholder)}
            prefix={<CalendarIcon className="size-3.5 text-muted-foreground" />}
            className={cn("min-w-0 justify-start font-normal", !label && "text-muted-foreground", className)}
          />
        }
      >
        {label ?? placeholder}
      </PopoverTrigger>
      <PopoverContent align={popoverAlignment} className="w-auto max-w-[calc(100vw-2rem)] p-3">
        {body}
      </PopoverContent>
    </Popover>
  )
}

export const Calendar = Object.assign(CalendarRoot, {
  Presets: CalendarPresets,
})

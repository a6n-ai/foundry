"use client"

import { zonedDateIso } from "@foundry/commons"
import { addDaysIso, zonedDayStart } from "@foundry/commons/util/dates"

import { cn } from "../cn"
import { Button } from "./button"
import { Input } from "./input"

export type FollowUpKey = "tomorrow" | "3d" | "1w" | "date"
export type FollowUpValue = { key: FollowUpKey; at: number; iso?: string }

const DAYS = { tomorrow: 1, "3d": 3, "1w": 7 } as const
const PICKS = [
  ["tomorrow", "Tomorrow"],
  ["3d", "3 days"],
  ["1w", "1 week"],
] as const
const TEN_HOURS = 10 * 60 * 60 * 1000

// ponytail: midnight + 10h is an hour off on the two DST-change days; fine for a follow-up reminder.
const tenAm = (iso: string, timeZone: string) => zonedDayStart(iso, timeZone) + TEN_HOURS

/** 10 in the morning, that many days after today in the time zone. */
export function followUpAt(pick: keyof typeof DAYS, now: number, timeZone: string): number {
  return tenAm(addDaysIso(zonedDateIso(now, timeZone), DAYS[pick]), timeZone)
}

export function FollowUpPicker({
  value,
  onChange,
  timeZone,
  now = Date.now(),
  label = "Next follow-up",
  className,
}: {
  value: FollowUpValue | null
  onChange: (value: FollowUpValue | null) => void
  timeZone: string
  now?: number
  label?: string
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cn("grid gap-2", className)}>
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        {PICKS.map(([key, text]) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={value?.key === key ? "default" : "outline"}
            aria-pressed={value?.key === key}
            onClick={() => onChange(value?.key === key ? null : { key, at: followUpAt(key, now, timeZone) })}
          >
            {text}
          </Button>
        ))}
        <Input
          type="date"
          size="small"
          wrapperClassName="w-auto"
          className="w-auto"
          aria-label="Pick follow-up date"
          value={value?.key === "date" ? (value.iso ?? "") : ""}
          onChange={(e) => {
            const iso = e.target.value
            onChange(iso ? { key: "date", iso, at: tenAm(iso, timeZone) } : null)
          }}
        />
      </div>
    </div>
  )
}

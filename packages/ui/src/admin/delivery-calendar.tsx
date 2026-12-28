"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useState } from "react"

import { cn } from "../cn"
import { Button } from "./button"

export type DeliveryTone = "neutral" | "ok" | "warn" | "bad" | "info"
export type DeliveryDayMark = { label: string; tone?: DeliveryTone }

const TONE: Record<DeliveryTone, string> = {
  neutral: "",
  ok: "bg-[color-mix(in_oklab,var(--success,var(--foreground))_12%,transparent)]",
  warn: "bg-[color-mix(in_oklab,var(--warning,var(--foreground))_12%,transparent)]",
  bad: "bg-destructive/10",
  info: "bg-[color-mix(in_oklab,var(--info,var(--foreground))_12%,transparent)]",
}

// Dates are plain ISO days, read and written in UTC so no time zone can shift one.
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`)
const iso = (date: Date) => date.toISOString().slice(0, 10)
const shift = (day: string, days: number) => iso(new Date(utc(day).getTime() + days * 86_400_000))
const format = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(utc(day))
const shiftMonth = (month: string, by: number) => {
  const date = utc(`${month}-01`)
  date.setUTCMonth(date.getUTCMonth() + by)
  return iso(date).slice(0, 7)
}

/** Six weeks starting on the week's first day, so the grid keeps its height from month to month. */
function cells(month: string, sundayWeek: boolean): string[] {
  const first = `${month}-01`
  const lead = (utc(first).getUTCDay() + (sundayWeek ? 0 : 6)) % 7
  return Array.from({ length: 42 }, (_, i) => shift(first, i - lead))
}

/** A plan's delivery days as a month grid or a list. It only picks a day: changes happen beside it. */
export function DeliveryCalendar({
  days,
  selected,
  onSelect,
  sundayWeek = false,
  lastLabel = "Last delivery",
  className,
}: {
  days: Record<string, DeliveryDayMark>
  selected: string
  onSelect: (day: string) => void
  sundayWeek?: boolean
  lastLabel?: string
  className?: string
}) {
  const [month, setMonth] = useState(selected.slice(0, 7))
  const [list, setList] = useState(false)
  const all = Object.keys(days).sort()
  const last = all.at(-1)
  const week = sundayWeek ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  const pick = (day: string) => {
    onSelect(day)
    setMonth(day.slice(0, 7))
  }
  const name = (day: string) => `${format(day, { day: "numeric", month: "short" })}, ${days[day]!.label}`

  return (
    <div data-slot="delivery-calendar" className={cn("grid content-start gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <span aria-live="polite" className="min-w-32 text-center text-sm font-medium">
            {format(`${month}-01`, { month: "long", year: "numeric" })}
          </span>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRightIcon aria-hidden="true" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["Month", "Delivery days"] as const).map((view) => (
            <Button key={view} type="button" size="sm" variant={list === (view !== "Month") ? "default" : "outline"} aria-pressed={list === (view !== "Month")} onClick={() => setList(view !== "Month")}>
              {view}
            </Button>
          ))}
          {last ? (
            <Button type="button" size="sm" variant="outline" onClick={() => pick(last)}>
              {lastLabel}
            </Button>
          ) : null}
        </div>
      </div>
      {list ? (
        <ul className="grid max-h-96 divide-y overflow-y-auto">
          {all.map((day) => (
            <li key={day}>
              <button type="button" aria-pressed={day === selected} onClick={() => pick(day)} className={cn("flex w-full justify-between gap-2 px-2 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", day === selected && "bg-muted")}>
                <span>{format(day, { weekday: "short", day: "numeric", month: "short" })}</span>
                <span className="text-muted-foreground">{days[day]!.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {week.map((d) => (
            <span key={d} aria-hidden="true" className="text-center text-xs text-muted-foreground">
              {d}
            </span>
          ))}
          {cells(month, sundayWeek).map((day) => {
            const mark = days[day]
            const outside = !day.startsWith(month)
            const number = <span className="font-mono text-xs tabular-nums">{Number(day.slice(8))}</span>
            if (!mark)
              return (
                <span key={day} className={cn("min-h-14 p-1.5 text-muted-foreground", outside && "opacity-40")}>
                  {number}
                </span>
              )
            return (
              <button
                key={day}
                type="button"
                aria-pressed={day === selected}
                aria-label={name(day)}
                onClick={() => onSelect(day)}
                className={cn(
                  "grid min-h-14 content-between gap-1 rounded-(--ui-radius-control) border p-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  TONE[mark.tone ?? "neutral"],
                  day === selected && "border-foreground ring-1 ring-foreground",
                  outside && "opacity-60",
                )}
              >
                {number}
                <span className="hidden truncate text-xs sm:block">{mark.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

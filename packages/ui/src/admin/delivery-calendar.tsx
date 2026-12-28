"use client"

import { ChevronLeftIcon, ChevronRightIcon, TruckIcon } from "lucide-react"
import { useState, type ReactNode } from "react"

import { cn } from "../cn"
import { Button } from "./button"

export type DeliveryTone = "neutral" | "ok" | "warn" | "bad" | "info"
export type DeliveryDayMark = {
  label: string
  tone?: DeliveryTone
  /** An app's own status color, used in place of a tone. */
  color?: string
  /** How many meals or tiffins arrive that day. */
  units?: number
}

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

const tint = (color?: string) => (color ? { backgroundColor: `color-mix(in oklab, ${color} 12%, transparent)` } : undefined)

/** A plan's delivery days as a month grid or a list. It only picks a day: changes happen beside it. */
export function DeliveryCalendar({
  days,
  selected,
  onSelect,
  defaultMonth,
  sundayWeek = false,
  anyDay = false,
  lastDay,
  lastLabel = "Last delivery",
  unitLabel = String,
  note,
  className,
}: {
  days: Record<string, DeliveryDayMark | DeliveryDayMark[]>
  selected: string | null
  onSelect: (day: string) => void
  /** The month first shown, as YYYY-MM, when no day is selected. */
  defaultMonth?: string
  sundayWeek?: boolean
  /** Days with nothing planned can be picked too. */
  anyDay?: boolean
  /** Where the last-delivery button goes, when it is not simply the last marked day. */
  lastDay?: string
  lastLabel?: string
  unitLabel?: (units: number) => string
  /** A line under the month grid. */
  note?: ReactNode
  className?: string
}) {
  const all = Object.keys(days).sort()
  const [month, setMonth] = useState((selected ?? defaultMonth ?? all[0] ?? iso(new Date())).slice(0, 7))
  const [list, setList] = useState(false)
  const marks = (day: string) => [days[day] ?? []].flat()
  const units = (day: string) => marks(day).reduce((n, m) => n + (m.units ?? 0), 0)
  const last = lastDay ?? all.at(-1)
  const week = sundayWeek ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  const pick = (day: string) => {
    onSelect(day)
    setMonth(day.slice(0, 7))
  }
  const name = (day: string) =>
    [format(day, { day: "numeric", month: "short" }), ...marks(day).map((m) => m.label), ...(units(day) ? [unitLabel(units(day))] : [])].join(", ")
  // Once anything is counted, the list is the days something arrives; a plan with no counts lists every marked day.
  const listed = all.some((d) => units(d)) ? all.filter((d) => units(d)) : all
  const months = [...new Set(listed.map((d) => d.slice(0, 7)))]
  const monthName = (m: string) => format(`${m}-01`, { month: "long", year: "numeric" })

  return (
    <div data-slot="delivery-calendar" className={cn("grid content-start gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <span aria-live="polite" className="min-w-32 text-center text-sm font-medium">
            {monthName(month)}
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
        listed.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No delivery days on this plan yet.</p>
        ) : (
          <div className="grid max-h-96 content-start gap-3 overflow-y-auto">
            {months.map((m) => {
              const inMonth = listed.filter((d) => d.startsWith(m))
              return (
                <section key={m}>
                  <h3 className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                    {monthName(m)} · {inMonth.length} {inMonth.length === 1 ? "delivery" : "deliveries"}
                  </h3>
                  <ul className="divide-y">
                    {inMonth.map((day) => (
                      <li key={day}>
                        <button type="button" aria-pressed={day === selected} onClick={() => pick(day)} className={cn("flex w-full items-center gap-3 px-2 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", day === selected && "bg-muted")}>
                          <span className="w-28 tabular-nums">{format(day, { weekday: "short", day: "numeric", month: "short" })}</span>
                          {units(day) ? (
                            <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                              <TruckIcon aria-hidden="true" className="size-3.5" />
                              {unitLabel(units(day))}
                            </span>
                          ) : null}
                          <span className="ml-auto inline-flex items-center gap-1.5 text-xs">
                            {marks(day)[0]!.color ? <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: marks(day)[0]!.color }} /> : null}
                            {marks(day)[0]!.label}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {week.map((d) => (
            <span key={d} aria-hidden="true" className="text-center text-xs text-muted-foreground">
              {d}
            </span>
          ))}
          {cells(month, sundayWeek).map((day) => {
            const dayMarks = marks(day)
            const outside = !day.startsWith(month)
            const number = <span className="font-mono text-xs tabular-nums">{Number(day.slice(8))}</span>
            if (!dayMarks.length && !anyDay)
              return (
                <span key={day} className={cn("min-h-14 p-1.5 text-muted-foreground", outside && "opacity-40")}>
                  {number}
                </span>
              )
            const first = dayMarks[0]
            return (
              <button
                key={day}
                type="button"
                aria-pressed={day === selected}
                aria-label={name(day)}
                onClick={() => onSelect(day)}
                style={tint(first?.color)}
                className={cn(
                  "grid min-h-14 content-between gap-1 rounded-(--ui-radius-control) border p-1 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  first ? TONE[first.tone ?? "neutral"] : "border-transparent text-muted-foreground hover:bg-muted",
                  day === selected && "border-foreground ring-1 ring-foreground",
                  outside && (first ? "opacity-60" : "opacity-40"),
                )}
              >
                <span className="flex flex-wrap items-center justify-between gap-x-1">
                  {number}
                  {units(day) ? (
                    <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground tabular-nums">
                      <TruckIcon aria-hidden="true" className="size-3" />
                      {units(day)}
                    </span>
                  ) : null}
                </span>
                {dayMarks.map((mark, i) => (
                  <span key={i} className="hidden truncate text-[0.6875rem] sm:block">
                    {mark.label}
                  </span>
                ))}
              </button>
            )
          })}
        </div>
      )}
      {!list && note ? <div className="text-xs text-muted-foreground">{note}</div> : null}
    </div>
  )
}

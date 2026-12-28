"use client"

import { isoDateInZone } from "@foundry/commons/util/dates"
import { ChevronDownIcon, ChevronUpIcon, ScrollTextIcon } from "lucide-react"
import { useState, type ComponentType, type ReactNode } from "react"

import { cn } from "../cn"
import { Badge } from "./badge"
import { Button } from "./button"

export type ActivityItem = {
  id: string
  type: string
  title: string
  createdAt: number
  actor: { label: string; kind: "system" | "staff" | "customer" }
  icon?: ComponentType<{ className?: string }>
  /** A text colour class for the icon. */
  tone?: string
  note?: string | null
  outcome?: string | null
  nextFollowUpAt?: number | null
  /** Folded into "N system events" when grouped and unfiltered. */
  system?: boolean
}

export type ActivityFilter = { key: string; label: string; types: readonly string[] | null }

const format = (at: number, timeZone: string, time = false) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone, ...(time ? { hour: "numeric", minute: "2-digit" } : {}) }).format(at)

/**
 * A record's history, newest first. `now` comes from the server: a client clock would hydrate
 * Today and Yesterday differently.
 */
export function ActivityTimeline({
  items,
  filters = [],
  emptyAction,
  grouped = false,
  now,
  timeZone,
  className,
}: {
  items: ActivityItem[]
  filters?: ActivityFilter[]
  emptyAction?: ReactNode
  grouped?: boolean
  now: number
  timeZone: string
  className?: string
}) {
  const [filter, setFilter] = useState(filters[0]?.key)
  const types = filters.find((f) => f.key === filter)?.types ?? null
  const rows = [...(types ? items.filter((a) => types.includes(a.type)) : items)].sort((a, b) => b.createdAt - a.createdAt)

  if (items.length === 0)
    return (
      <div className={cn("grid place-items-center gap-3 py-10 text-sm text-muted-foreground", className)}>
        <ScrollTextIcon aria-hidden="true" className="size-6" />
        No activity yet
        {emptyAction}
      </div>
    )

  const days: { key: string; rows: ActivityItem[] }[] = []
  if (grouped)
    for (const row of rows) {
      const key = isoDateInZone(row.createdAt, timeZone)
      const last = days.at(-1)
      if (last?.key === key) last.rows.push(row)
      else days.push({ key, rows: [row] })
    }
  const today = isoDateInZone(now, timeZone)
  const yesterday = isoDateInZone(now - 86_400_000, timeZone)

  return (
    <div data-slot="activity-timeline" className={cn("grid gap-4", className)}>
      {filters.length ? (
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <Button key={f.key} type="button" size="sm" variant={filter === f.key ? "default" : "outline"} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
            </Button>
          ))}
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing matches this filter.</p>
      ) : !grouped ? (
        <Rows items={rows} timeZone={timeZone} />
      ) : (
        days.map((day) => {
          const fold = types === null
          const main = fold ? day.rows.filter((r) => !r.system) : day.rows
          const system = fold ? day.rows.filter((r) => r.system) : []
          return (
            <section key={day.key} className="grid gap-3">
              <h3 className="text-xs font-medium text-muted-foreground">
                {day.key === today ? "Today" : day.key === yesterday ? "Yesterday" : format(day.rows[0]!.createdAt, timeZone)}
              </h3>
              {main.length ? <Rows items={main} timeZone={timeZone} /> : null}
              {system.length ? <SystemEvents items={system} timeZone={timeZone} /> : null}
            </section>
          )
        })
      )}
    </div>
  )
}

function Rows({ items, timeZone }: { items: ActivityItem[]; timeZone: string }) {
  return (
    <ol className="grid">
      {items.map((a) => {
        const Icon = a.icon ?? ScrollTextIcon
        return (
          // The line joins one icon to the next, so the last row has none.
          <li key={a.id} className="relative flex gap-3 pb-4 before:absolute before:inset-y-7 before:left-3.5 before:w-px before:bg-border last:pb-0 last:before:hidden">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full border bg-card">
              <Icon className={cn("size-3.5", a.tone)} />
            </span>
            <div className="grid min-w-0 flex-1 gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-sm font-medium">{a.title}</p>
                <time dateTime={new Date(a.createdAt).toISOString()} className="text-xs text-muted-foreground tabular-nums">
                  {format(a.createdAt, timeZone, true)}
                </time>
              </div>
              <p className="flex flex-wrap items-center gap-2 text-xs">
                <span className={a.actor.kind === "system" ? "text-muted-foreground" : "text-foreground"}>{a.actor.label}</span>
                {a.actor.kind === "system" ? null : <Badge size="sm">{a.actor.kind === "staff" ? "Staff" : "Customer"}</Badge>}
              </p>
              {a.note ? <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">{a.note}</p> : null}
              {a.outcome || a.nextFollowUpAt != null ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {a.outcome ? <Badge size="sm">{a.outcome}</Badge> : null}
                  {a.nextFollowUpAt != null ? (
                    <Badge size="sm" variant="blue">
                      Follow-up {format(a.nextFollowUpAt, timeZone)}
                    </Badge>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function SystemEvents({ items, timeZone }: { items: ActivityItem[]; timeZone: string }) {
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronUpIcon : ChevronDownIcon
  return (
    <div className="grid justify-items-start gap-1">
      <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Chevron aria-hidden="true" />
        {items.length} system {items.length === 1 ? "event" : "events"}
      </Button>
      {open ? (
        <ul className="grid w-full gap-1 text-xs text-muted-foreground">
          {items.map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>{a.title}</span>
              <span className="tabular-nums">{format(a.createdAt, timeZone, true)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

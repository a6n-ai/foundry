"use client"

import type { ReactNode } from "react"

import { cn } from "../cn"
import { initials } from "../initials"
import { ErrorState } from "./error-state"
import { Panel } from "./panel"
import { ConsoleLink } from "./router"

export type WorkQueueItem = {
  key: string
  name: string
  to: string
  /** Why it is here now: a due date, a missing phone. */
  reason?: ReactNode
  status?: ReactNode
  actions?: ReactNode
  busy?: boolean
}

/** The next few records to act on, as cards above a list. */
export function WorkQueue({
  title,
  meta,
  items,
  empty,
  error,
  className,
}: {
  title: string
  /** The line beside the title: owner picker, "N to act on", View all. */
  meta?: ReactNode
  items: WorkQueueItem[]
  empty: ReactNode
  error?: string
  className?: string
}) {
  return (
    <Panel flush title={title} action={meta ? <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{meta}</div> : undefined} className={className}>
      {error ? (
        <ErrorState error={error} errorText={() => error} />
      ) : items.length === 0 ? (
        <div className="text-sm text-muted-foreground">{empty}</div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-3">
          {items.map((item) => (
            <li key={item.key} aria-busy={item.busy || undefined} className={cn("flex min-w-0 items-center gap-3 rounded-(--ui-radius-card) border p-3", item.busy && "opacity-60")}>
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium">
                {initials(item.name)}
              </span>
              <div className="grid min-w-0 flex-1 gap-0.5">
                <div className="flex min-w-0 items-center gap-2">
                  <ConsoleLink to={item.to} className="min-w-0 truncate text-sm font-medium hover:underline">
                    {item.name}
                  </ConsoleLink>
                  {item.status ? <span className="shrink-0">{item.status}</span> : null}
                </div>
                {item.reason ? <div className="truncate text-xs text-muted-foreground">{item.reason}</div> : null}
              </div>
              {item.actions ? <div className="flex shrink-0 items-center gap-1">{item.actions}</div> : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

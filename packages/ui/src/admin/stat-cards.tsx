import type { ComponentType, ReactNode } from "react"

import { cn } from "../cn"

export type StatItem = {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  tone?: "ok" | "bad" | "warn"
  /** Dot colour; defaults to var(--chart-N) by position. */
  dot?: string
}

const TONE = { ok: "text-(--success,var(--foreground))", bad: "text-destructive", warn: "text-(--warning,var(--foreground))" }

const XL_COLS = ["", "xl:grid-cols-1", "xl:grid-cols-2", "xl:grid-cols-3", "xl:grid-cols-4", "xl:grid-cols-5"]
const MD_COLS = ["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3"]
const SPAN = ["", "col-span-1", "col-span-2"]
const MD_SPAN = ["", "md:col-span-1", "md:col-span-2", "md:col-span-3"]
const XL_SPAN = ["", "xl:col-span-1", "xl:col-span-2", "xl:col-span-3", "xl:col-span-4", "xl:col-span-5"]

// The last card stretches over whatever the final row leaves empty.
export function statGrid(n: number) {
  const pick = (options: number[]) => options.find((c) => c <= n && n % c === 0) ?? Math.min(n, options[0]!)
  const xl = pick([5, 4, 3, 2])
  const md = pick([3, 2])
  const base = Math.min(n, 2)
  const span = (cols: number) => (n % cols === 0 ? 1 : cols - (n % cols) + 1)
  return {
    grid: cn(base === 1 ? "grid-cols-1" : "grid-cols-2", MD_COLS[md], XL_COLS[xl]),
    last: cn(SPAN[span(base)], MD_SPAN[span(md)], XL_SPAN[span(xl)]),
  }
}

export function StatCards({ items, className }: { items: StatItem[]; className?: string }) {
  if (!items.length) return null
  const { grid, last } = statGrid(items.length)
  return (
    <div data-slot="stat-cards" className={cn("overflow-hidden rounded-(--ui-radius-card) border", className)}>
      <div className={cn("grid gap-px bg-border", grid)}>
        {items.map(({ label, value, hint, icon: Icon, tone, dot }, i) => (
          <div key={label} data-slot="stat-card" className={cn("flex h-full min-w-0 flex-col gap-4 bg-card p-4 sm:p-5", i === items.length - 1 && last)}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: dot ?? `var(--chart-${(i % 5) + 1})` }} />
                <h3 className="min-w-0 truncate text-sm font-medium text-muted-foreground">{label}</h3>
              </div>
              {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden /> : null}
            </div>
            <div className="flex flex-col gap-0.5">
              <span className={cn("text-2xl leading-8 font-semibold tracking-tight wrap-break-word tabular-nums", tone && TONE[tone])}>{value}</span>
              {hint ? <div className="text-xs text-muted-foreground">{hint}</div> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

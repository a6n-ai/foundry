"use client"

import type { ComponentType } from "react"

import { cn } from "../cn"

export type StatusOption<V extends string> = {
  value: V
  label: string
  icon: ComponentType<{ className?: string }>
  /** Classes for the icon's square: a text colour and a pale background. */
  tone?: string
}

/** A status picker drawn as grouped tiles, so every choice and the current one are in view. */
export function StatusTiles<V extends string>({
  groups,
  current,
  onPick,
  disabled = false,
  className,
}: {
  groups: { label: string; options: StatusOption<V>[] }[]
  current: V
  onPick: (value: V) => void
  disabled?: boolean
  className?: string
}) {
  return (
    <div data-slot="status-tiles" className={cn("flex flex-wrap gap-4", className)}>
      {groups.map((group) => (
        <div key={group.label} role="group" aria-label={group.label} className="grid content-start gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">{group.label}</span>
          <div className="flex flex-wrap gap-1">
            {group.options.map(({ value, label, icon: Icon, tone = "bg-muted text-foreground" }) => (
              <button
                key={value}
                type="button"
                disabled={disabled}
                aria-pressed={value === current}
                onClick={() => onPick(value)}
                className={cn(
                  "flex w-20 flex-col items-center gap-1.5 rounded-(--ui-radius-control) border p-1.5 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                  value === current ? "border-foreground bg-accent" : "border-transparent hover:bg-muted",
                )}
              >
                <span className={cn("grid size-10 place-items-center rounded-(--ui-radius-control)", tone)} aria-hidden="true">
                  <Icon className="size-5" />
                </span>
                <span className="text-xs leading-tight">{label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

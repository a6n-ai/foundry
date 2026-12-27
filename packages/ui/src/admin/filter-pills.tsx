"use client"

import { useState } from "react"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import { cn } from "../cn"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "../toggle-group"
import { Button } from "./button"

export type FilterPill<T extends string = string> = { value: T; label: string; count?: number }

export type FilterPillsProps<T extends string = string> = {
  /** Names the row for screen readers. */
  label: string
  pills: FilterPill<T>[]
  /** Rarer views, behind the arrow. A chosen one is named on it. */
  more?: FilterPill<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

const pillClassName = "h-8 rounded-(--ui-radius-badge) px-3 text-sm font-normal text-muted-foreground"
const chosenClassName = "bg-accent font-medium text-foreground"

function Count({ count }: { count?: number }) {
  if (!count) return null
  return <span className="text-xs tabular-nums">{count > 99 ? "99+" : count}</span>
}

// Views of one list. Pills narrow what is listed; SearchTabs changes the section of a page.
export function FilterPills<T extends string = string>({ label, pills, more = [], value, onChange, className }: FilterPillsProps<T>) {
  // A page may change `value` only once the new list has loaded, so the picked pill is marked at the click.
  const [picked, setPicked] = useState<{ from: T; to: T } | null>(null)
  if (picked && picked.from !== value) setPicked(null)
  const current = picked && picked.from === value ? picked.to : value
  const hidden = more.find((pill) => pill.value === current)

  function choose(next: T) {
    if (next === current) return
    setPicked({ from: value, to: next })
    onChange(next)
  }

  const arrow = <ChevronDownIcon className="size-4" aria-hidden="true" />

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={1.5}
        aria-label={label}
        className="flex-wrap"
        value={hidden ? "" : current}
        onValueChange={(next) => {
          // Pressing the chosen pill would clear it, and a list always has a view.
          if (next) choose(next as T)
        }}
      >
        {pills.map((pill) => (
          <ToggleGroupItem key={pill.value} value={pill.value} className={cn(pillClassName, pill.value === current && chosenClassName)}>
            {pill.label}
            <Count count={pill.count} />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {more.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                aria-label={hidden ? `${hidden.label}, more views` : "More views"}
                className={cn(pillClassName, hidden ? chosenClassName : "px-2")}
                // Button stacks an icon placed beside a label, so there it goes in the suffix.
                suffix={hidden ? arrow : undefined}
              />
            }
          >
            {hidden ? (
              <span className="inline-flex items-center gap-1.5">
                {hidden.label}
                <Count count={hidden.count} />
              </span>
            ) : (
              arrow
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            {more.map((pill) => (
              <DropdownMenuItem key={pill.value} onClick={() => choose(pill.value)}>
                {pill.label}
                <Count count={pill.count} />
                {pill.value === current ? <CheckIcon className="ml-auto" aria-hidden="true" /> : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}

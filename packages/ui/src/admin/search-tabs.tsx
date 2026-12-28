"use client"

import { useState } from "react"
import { ConsoleLink, useConsoleRouter } from "./router"

// The rule is an inset shadow, not a border: the row scrolls sideways, which would clip an underline drawn over a border.
export const tabListClassName =
  "mb-6 flex gap-6 overflow-x-auto px-3.5 shadow-[inset_0_-1px_0_var(--border)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"

export const tabClassName =
  "inline-flex h-12 shrink-0 items-center gap-2 border-b-2 border-transparent px-0.5 pt-0.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring data-[active=true]:border-foreground data-[active=true]:text-foreground"

export function SearchTabs({
  param,
  tabs,
  reset = [],
  replace,
}: {
  param: string
  tabs: { value: string; label: string; count?: number }[]
  reset?: string[]
  /** Switch without a new history entry. */
  replace?: boolean
}) {
  const { useSearch, usePathname } = useConsoleRouter()
  const search = useSearch()
  const pathname = usePathname()
  const asked = search[param] == null ? undefined : String(search[param])
  // An address naming no tab here (an old link, or a tab this viewer cannot open) shows the first one.
  const shown = tabs.some((tab) => tab.value === asked) ? asked : tabs[0]?.value
  // The search on screen changes only once the new list has loaded, so the picked tab is marked at the click.
  const [picked, setPicked] = useState<{ from?: string; to: string } | null>(null)
  if (picked && picked.from !== shown) setPicked(null)
  const current = picked && picked.from === shown ? picked.to : shown
  return (
    <nav aria-label="Views" className={tabListClassName}>
      {tabs.map((tab) => {
        const active = tab.value === current
        const next = { ...search, [param]: tab.value }
        for (const key of reset) delete next[key]
        return (
          <ConsoleLink
            key={tab.value}
            to={pathname}
            search={next}
            replace={replace}
            aria-current={active ? "page" : undefined}
            data-active={active}
            onClick={(e) => {
              if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) setPicked({ from: shown, to: tab.value })
            }}
            className={tabClassName}
          >
            {tab.label}
            {tab.count != null ? <span className="text-xs tabular-nums text-muted-foreground">{tab.count}</span> : null}
          </ConsoleLink>
        )
      })}
    </nav>
  )
}

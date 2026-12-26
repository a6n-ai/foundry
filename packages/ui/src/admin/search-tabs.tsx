"use client"

import { useState } from "react"
import { ConsoleLink, useConsoleRouter } from "./router"

export const tabClassName =
  "inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:bg-muted data-[active=true]:font-medium data-[active=true]:text-foreground"

export function SearchTabs({
  param,
  tabs,
  reset = [],
}: {
  param: string
  tabs: { value: string; label: string; count?: number }[]
  reset?: string[]
}) {
  const { useSearch, usePathname } = useConsoleRouter()
  const search = useSearch()
  const pathname = usePathname()
  const shown = search[param] == null ? tabs[0]?.value : String(search[param])
  // The search on screen changes only once the new list has loaded, so the picked tab is marked at the click.
  const [picked, setPicked] = useState<{ from?: string; to: string } | null>(null)
  if (picked && picked.from !== shown) setPicked(null)
  const current = picked && picked.from === shown ? picked.to : shown
  return (
    <nav aria-label="Views" className="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map((tab) => {
        const active = tab.value === current
        const next = { ...search, [param]: tab.value }
        for (const key of reset) delete next[key]
        return (
          <ConsoleLink
            key={tab.value}
            to={pathname}
            search={next}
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

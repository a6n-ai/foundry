"use client"

import type { ReactNode } from "react"
import { PageHeader } from "../page-header"
import { ConsoleLink, useConsoleRouter } from "../router"
import { tabClassName } from "../search-tabs"

export function OrganizationFrame({ tabs, children }: { tabs: { to: string; label: string; hidden?: boolean }[]; children: ReactNode }) {
  const pathname = useConsoleRouter().usePathname()
  // Longest match: the index tab's path prefixes every other tab's.
  const current = tabs
    .filter((t) => pathname === t.to || pathname.startsWith(`${t.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]
  return (
    <>
      <PageHeader crumbs={[{ label: "Organization", to: tabs[0]?.to }, ...(current ? [{ label: current.label }] : [])]} />
      <nav aria-label="Organization" className="flex gap-1 overflow-x-auto px-3 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs
          .filter((t) => !t.hidden)
          .map((t) => (
            <ConsoleLink
              key={t.to}
              to={t.to}
              aria-current={t === current ? "page" : undefined}
              data-active={t === current}
              className={tabClassName}
            >
              {t.label}
            </ConsoleLink>
          ))}
      </nav>
      {children}
    </>
  )
}

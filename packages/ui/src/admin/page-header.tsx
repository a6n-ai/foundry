"use client"

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "../breadcrumb"
import { SidebarTrigger } from "../sidebar"
import { cn } from "../cn"
import { Fragment, useEffect, type ReactNode } from "react"
import { useConsoleShell } from "./app-shell"
import { ConsoleLink, type ConsoleSearch } from "./router"

export type Crumb = { label: string; to?: string; search?: ConsoleSearch }

// The title row alone, for an app that keeps its own shell.
export function PageTitle({
  title,
  description,
  badge,
  actions,
  className,
}: {
  title: string
  description?: string
  badge?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-4 gap-y-3", className)}>
      <div className="grid min-w-0 grid-cols-1 gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="min-w-0 text-3xl font-semibold tracking-tight wrap-break-word">{title}</h1>
          {badge}
        </div>
        {description ? <p className="text-base text-muted-foreground wrap-break-word">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function PageHeader({
  crumbs,
  badge,
  actions,
  description,
}: {
  crumbs: Crumb[]
  badge?: ReactNode
  actions?: ReactNode
  description?: string
}) {
  const { appName, scope } = useConsoleShell()
  const last = crumbs.length - 1
  const title = crumbs[last]?.label

  useEffect(() => {
    if (title) document.title = `${title} · ${appName}`
  }, [title, appName])

  return (
    <>
      <header className="border-b">
        <div className="flex h-14 items-center gap-2 px-3">
          <SidebarTrigger size="icon" className="md:hidden" />
          {/* A phone has room for the scope and the page; the sections between are in the sidebar. */}
          <Breadcrumb className={scope ? "max-sm:[&_li:not(:first-child):not(:nth-last-child(-n+2))]:hidden" : undefined}>
            <BreadcrumbList>
              {scope ? (
                <>
                  <BreadcrumbItem>
                    <span>{scope}</span>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator>/</BreadcrumbSeparator>
                </>
              ) : null}
              {crumbs.map((crumb, i) => (
                <Fragment key={i}>
                  {i > 0 ? <BreadcrumbSeparator>{scope ? "/" : undefined}</BreadcrumbSeparator> : null}
                  <BreadcrumbItem>
                    {i < last && crumb.to ? (
                      <BreadcrumbLink render={<ConsoleLink to={crumb.to} search={crumb.search} />}>{crumb.label}</BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      {title ? <PageTitle title={title} badge={badge} actions={actions} description={description} className="px-4 pt-8 pb-6" /> : null}
    </>
  )
}

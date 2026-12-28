"use client"

import { InfoIcon } from "lucide-react"
import { createContext, useContext, type ReactNode } from "react"

import { cn } from "../cn"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"

const InList = createContext<"stacked" | "rows" | null>(null)

const COLUMNS = { 1: "grid-cols-1", 2: "grid-cols-1 sm:grid-cols-2", 3: "grid-cols-1 sm:grid-cols-3" }

// `rows` sets each term beside its value with a hairline between, for a record's details.
export function DescriptionList({
  children,
  columns = 1,
  layout = "stacked",
  className,
}: {
  children: ReactNode
  columns?: 1 | 2 | 3
  layout?: "stacked" | "rows"
  className?: string
}) {
  return (
    <dl data-slot="description-list" data-layout={layout} className={cn("grid", layout === "stacked" && "gap-4", COLUMNS[columns], className)}>
      <InList.Provider value={layout}>{children}</InList.Provider>
    </dl>
  )
}

export function Description({
  title,
  content,
  tooltip,
  right = false,
  ellipsis = false,
  className,
  action,
}: {
  title: string
  content: ReactNode
  tooltip?: string
  right?: boolean
  ellipsis?: boolean
  className?: string
  /** A control for this value, such as an Edit button. */
  action?: ReactNode
}) {
  const inList = useContext(InList)
  const rows = inList === "rows"
  const value = content === null || content === undefined || content === "" ? "—" : content
  const item = (
    <div
      data-slot="description"
      className={cn(
        "min-w-0",
        rows && "grid gap-0.5 border-b py-2.5 first:pt-0 last:border-0 last:pb-0 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-3",
        right && "text-right",
        className,
      )}
    >
      <dt className={cn("flex items-center gap-1 text-sm text-muted-foreground", right && "justify-end")}>
        {title}
        {tooltip ? (
          <Tooltip>
            <TooltipTrigger aria-label={`About ${title}`} className="inline-flex shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <InfoIcon className="size-3.5" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{tooltip}</TooltipContent>
          </Tooltip>
        ) : null}
      </dt>
      <dd
        className={cn(
          "min-w-0 text-sm",
          !rows && "mt-1",
          action ? "flex items-center justify-between gap-2" : ellipsis ? "truncate" : "wrap-break-word",
        )}
        title={ellipsis && typeof content === "string" ? content : undefined}>
        {action ? (
          <>
            <span className={cn("min-w-0 flex-1", ellipsis ? "truncate" : "wrap-break-word")}>{value}</span>
            <span className="shrink-0">{action}</span>
          </>
        ) : (
          value
        )}
      </dd>
    </div>
  )
  return inList ? item : <dl>{item}</dl>
}

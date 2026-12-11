"use client"

import { InfoIcon } from "lucide-react"
import { createContext, useContext, type ReactNode } from "react"

import { cn } from "../cn"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"

const InList = createContext(false)

const COLUMNS = { 1: "grid-cols-1", 2: "grid-cols-1 sm:grid-cols-2", 3: "grid-cols-1 sm:grid-cols-3" }

export function DescriptionList({ children, columns = 1, className }: { children: ReactNode; columns?: 1 | 2 | 3; className?: string }) {
  return (
    <dl data-slot="description-list" className={cn("grid gap-4", COLUMNS[columns], className)}>
      <InList.Provider value={true}>{children}</InList.Provider>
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
}: {
  title: string
  content: ReactNode
  tooltip?: string
  right?: boolean
  ellipsis?: boolean
  className?: string
}) {
  const inList = useContext(InList)
  const item = (
    <div data-slot="description" className={cn("min-w-0", right && "text-right", className)}>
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
      <dd className={cn("mt-1 text-sm", ellipsis ? "truncate" : "wrap-break-word")} title={ellipsis && typeof content === "string" ? content : undefined}>
        {content === null || content === undefined || content === "" ? "—" : content}
      </dd>
    </div>
  )
  return inList ? item : <dl>{item}</dl>
}

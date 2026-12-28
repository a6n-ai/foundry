import type { ReactNode } from "react"

import { cn } from "../cn"

// One large framed panel for a list or its empty state; ResourceTable drops its own inset inside it.
// `flush` for a page that already pads its content. With a `title` it is a headed card instead.
export function Panel({
  children,
  flush,
  title,
  description,
  action,
  className,
}: {
  children: ReactNode
  flush?: boolean
  title?: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  if (!title) {
    return (
      <div data-slot="card-content" className={cn(!flush && "mx-4 mb-4", "overflow-hidden rounded-(--ui-radius-card) border bg-card", className)}>
        {children}
      </div>
    )
  }
  return (
    <section className={cn("grid min-w-0 grid-cols-1 content-start gap-3 rounded-(--ui-radius-card) border bg-card p-4", !flush && "mx-4 mb-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid min-w-0 grid-cols-1 gap-0.5">
          <h2 className="text-sm font-medium wrap-break-word">{title}</h2>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

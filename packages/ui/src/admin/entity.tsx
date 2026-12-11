"use client"

import { cloneElement, createContext, useContext, type HTMLAttributes, type ReactElement, type ReactNode } from "react"

import { cn } from "../cn"

const InList = createContext(false)

// Controls inside the left and middle columns sit above a stretched link.
const raised = "[&_:is(a,button,input,label)]:relative"

export function EntityList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul data-slot="entity-list" className={cn("divide-y overflow-hidden rounded-(--ui-radius-card) border bg-card", className)}>
      <InList.Provider value={true}>{children}</InList.Provider>
    </ul>
  )
}

export function Entity({
  left,
  right,
  link,
  as,
  children,
  className,
  leftClassName,
  rightClassName,
  ...props
}: HTMLAttributes<HTMLElement> & {
  left?: ReactNode
  right?: ReactNode
  link?: ReactElement<{ className?: string }>
  as?: "li" | "div"
  leftClassName?: string
  rightClassName?: string
}) {
  const inList = useContext(InList)
  const Row = as ?? (inList ? "li" : "div")
  return (
    <Row
      data-slot="entity"
      className={cn(
        "relative flex min-w-0 items-center gap-3 px-4 py-3",
        !inList && "rounded-(--ui-radius-card) border bg-card",
        link && "hover:bg-muted/50",
        className
      )}
      {...props}
    >
      {link
        ? cloneElement(link, {
            className: cn(link.props.className, "absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"),
          })
        : null}
      {left ? <div className={cn("shrink-0", raised, leftClassName)}>{left}</div> : null}
      <div className={cn("flex min-w-0 flex-1 items-center gap-4", raised)}>{children}</div>
      {right ? <div className={cn("relative flex shrink-0 items-center gap-2 text-sm", rightClassName)}>{right}</div> : null}
    </Row>
  )
}

export function EntityContent({
  title,
  description,
  fill = false,
  className,
}: {
  title?: ReactNode
  description?: ReactNode
  fill?: boolean
  className?: string
}) {
  return (
    <div data-slot="entity-content" className={cn("min-w-0", fill && "flex-1", className)}>
      {title ? <div className="truncate text-sm font-medium">{title}</div> : null}
      {description ? <div className="truncate text-sm text-muted-foreground">{description}</div> : null}
    </div>
  )
}

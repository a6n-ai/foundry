"use client"

import * as React from "react"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "../cn"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../collapsible"

type GroupContextValue = {
  multiple: boolean
  activeId: string | null
  setActiveId: (id: string | null) => void
}

const CollapseGroupContext = React.createContext<GroupContextValue | null>(null)

export type CollapseGroupProps = React.ComponentProps<"div"> & {
  multiple?: boolean
}

export function CollapseGroup({
  multiple = false,
  className,
  children,
  ...props
}: CollapseGroupProps) {
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const value = React.useMemo(
    () => ({ multiple, activeId, setActiveId }),
    [multiple, activeId]
  )

  return (
    <CollapseGroupContext.Provider value={value}>
      <div
        data-slot="collapse-group"
        className={cn("divide-y divide-border border-y border-border", className)}
        {...props}
      >
        {children}
      </div>
    </CollapseGroupContext.Provider>
  )
}

export type CollapseProps = {
  title: React.ReactNode
  subtitle?: React.ReactNode
  defaultExpanded?: boolean
  expanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  size?: "small" | "medium"
  card?: boolean
  id?: string
  className?: string
  children?: React.ReactNode
}

export function Collapse({
  title,
  subtitle,
  defaultExpanded = false,
  expanded,
  onExpandedChange,
  size = "medium",
  card = false,
  id,
  className,
  children,
}: CollapseProps) {
  const generatedId = React.useId()
  const itemId = id ?? generatedId
  const group = React.useContext(CollapseGroupContext)
  const [innerOpen, setInnerOpen] = React.useState(defaultExpanded)

  // Register defaultExpanded item in single-select CollapseGroup on first mount.
  React.useEffect(() => {
    if (group && !group.multiple && defaultExpanded && group.activeId === null) {
      group.setActiveId(itemId)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const isControlled = expanded !== undefined
  const isOpen = isControlled
    ? expanded
    : group && !group.multiple
      ? group.activeId === itemId
      : innerOpen

  function handleOpenChange(next: boolean) {
    if (!isControlled) {
      if (group && !group.multiple) {
        group.setActiveId(next ? itemId : null)
      } else {
        setInnerOpen(next)
      }
    }
    onExpandedChange?.(next)
  }

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={handleOpenChange}
      className={cn(
        "min-w-0",
        !group && "border-b border-border",
        card && "rounded-(--ui-radius-card) border border-border bg-card px-4",
        className
      )}
    >
      <CollapsibleTrigger
        className={cn(
          "flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 text-left font-medium text-foreground transition-none outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50",
          size === "small" ? "py-2.5 text-sm" : "py-4 text-base"
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate">{title}</span>
          {subtitle ? (
            <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
              {subtitle}
            </span>
          ) : null}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className={cn("size-4 shrink-0 text-muted-foreground", isOpen && "rotate-180")}
        />
      </CollapsibleTrigger>
      <CollapsibleContent
        keepMounted
        className={cn("min-w-0 overflow-hidden text-sm text-muted-foreground", size === "small" ? "pb-3" : "pb-4")}
      >
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }

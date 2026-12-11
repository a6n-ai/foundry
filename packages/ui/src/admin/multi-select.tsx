"use client"

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { ChevronsUpDownIcon } from "lucide-react"
import { Button } from "../button"
import { Checkbox } from "../checkbox"
import { cn } from "../cn"
import { Popover, PopoverContent, PopoverTrigger } from "../popover"

type MultiSelectContextValue = {
  open: boolean
}

const MultiSelectContext = createContext<MultiSelectContextValue>({ open: false })

export type MultiSelectRootProps = {
  children: ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export function MultiSelectRoot({
  children,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
}: MultiSelectRootProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen)
  const open = controlledOpen ?? innerOpen

  function handleOpenChange(next: boolean) {
    if (controlledOpen === undefined) setInnerOpen(next)
    onOpenChange?.(next)
  }

  return (
    <MultiSelectContext.Provider value={{ open }}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        {children}
      </Popover>
    </MultiSelectContext.Provider>
  )
}

export type MultiSelectTriggerProps = ComponentProps<typeof Button>

export function MultiSelectTrigger({
  children,
  variant = "outline",
  className,
  ...props
}: MultiSelectTriggerProps) {
  const { open } = useContext(MultiSelectContext)

  return (
    <PopoverTrigger
      disabled={props.disabled}
      render={
        <Button
          type="button"
          data-slot="multi-select-trigger"
          variant={variant}
          aria-expanded={open}
          className={cn("min-w-0 justify-between gap-2", className)}
          {...props}
        />
      }
    >
      <span className="min-w-0 truncate">{children}</span>
      <ChevronsUpDownIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </PopoverTrigger>
  )
}

export type MultiSelectContentProps = Omit<ComponentProps<typeof PopoverContent>, "children"> & {
  children?: ReactNode
}

export function MultiSelectContent({
  children,
  className,
  onKeyDown,
  ...props
}: MultiSelectContentProps) {
  const listRef = useRef<HTMLDivElement>(null)

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e)
    if (e.defaultPrevented) return

    const container = listRef.current
    if (!container) return
    const rows = Array.from(
      container.querySelectorAll<HTMLElement>('[data-slot="multi-select-row"]')
    )
    if (rows.length === 0) return

    const active = document.activeElement as HTMLElement | null
    const rowIdx = rows.findIndex((row) => row.contains(active))
    if (rowIdx === -1) return

    const currentRow = rows[rowIdx]
    const checkbox = currentRow.querySelector<HTMLElement>('[role="checkbox"]')
    const actionBtn = currentRow.querySelector<HTMLElement>('[data-slot="multi-select-action"]')
    const isActionFocused = actionBtn != null && (active === actionBtn || actionBtn.contains(active))

    if (e.key === "ArrowDown") {
      e.preventDefault()
      const nextRow = rows[(rowIdx + 1) % rows.length]
      const target = isActionFocused
        ? nextRow.querySelector<HTMLElement>('[data-slot="multi-select-action"]') ??
          nextRow.querySelector<HTMLElement>('[role="checkbox"]')
        : nextRow.querySelector<HTMLElement>('[role="checkbox"]')
      target?.focus()
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      const prevRow = rows[(rowIdx - 1 + rows.length) % rows.length]
      const target = isActionFocused
        ? prevRow.querySelector<HTMLElement>('[data-slot="multi-select-action"]') ??
          prevRow.querySelector<HTMLElement>('[role="checkbox"]')
        : prevRow.querySelector<HTMLElement>('[role="checkbox"]')
      target?.focus()
    } else if (e.key === "ArrowRight" && !isActionFocused && actionBtn) {
      e.preventDefault()
      actionBtn.focus()
    } else if (e.key === "ArrowLeft" && isActionFocused && checkbox) {
      e.preventDefault()
      checkbox.focus()
    }
  }

  return (
    <PopoverContent
      role="group"
      aria-label="Options"
      className={cn("w-64 gap-0.5 p-1", className)}
      {...props}
    >
      <div ref={listRef} onKeyDown={handleKeyDown} className="grid gap-0.5">
        {children}
      </div>
    </PopoverContent>
  )
}

export type MultiSelectRowProps = {
  name: string
  checked: boolean
  onChange: () => void
  onSelectOnly?: () => void
  onSelectAll?: () => void
  selectedCount: number
  totalCount: number
  disabled?: boolean
  className?: string
}

export function MultiSelectRow({
  name,
  checked,
  onChange,
  onSelectOnly,
  onSelectAll,
  selectedCount,
  disabled = false,
  className,
}: MultiSelectRowProps) {
  const showSelectAll = checked && selectedCount === 1 && onSelectAll != null
  const actionLabel = showSelectAll ? "Select All" : onSelectOnly ? "Only" : null

  return (
    <div
      data-slot="multi-select-row"
      className={cn(
        "group/row flex items-center justify-between gap-2 rounded-(--ui-menu-item-radius) px-2 py-1.5 text-sm hover:bg-muted focus-within:bg-muted",
        disabled && "pointer-events-none opacity-50",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Checkbox
          aria-label={`Select ${name}`}
          checked={checked}
          disabled={disabled}
          onCheckedChange={() => onChange()}
        />
        <span
          className="min-w-0 flex-1 cursor-default truncate select-none"
          onClick={() => {
            if (!disabled) onChange()
          }}
        >
          {name}
        </span>
      </div>
      {actionLabel ? (
        <button
          type="button"
          data-slot="multi-select-action"
          disabled={disabled}
          aria-label={showSelectAll ? "Select All" : `Select only ${name}`}
          onClick={() => {
            if (showSelectAll) onSelectAll?.()
            else onSelectOnly?.()
          }}
          className="shrink-0 rounded-(--ui-radius-control-xs) px-1.5 py-0.5 text-xs font-medium text-muted-foreground opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 hover:bg-background hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}

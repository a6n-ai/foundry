"use client"

import {
  cloneElement,
  createContext,
  isValidElement,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"

import { cn } from "../cn"
import { useIsomorphicLayoutEffect } from "../use-isomorphic-layout-effect"

interface ContextMenuContextValue {
  open: boolean
  position: { x: number; y: number }
  openAt: (x: number, y: number) => void
  close: (restoreFocus?: boolean) => void
  triggerRef: RefObject<HTMLDivElement | null>
  contentRef: RefObject<HTMLDivElement | null>
}

const ContextMenuContext = createContext<ContextMenuContextValue | null>(null)

function useContextMenu() {
  const ctx = useContext(ContextMenuContext)
  if (!ctx) {
    throw new Error("ContextMenu components must be rendered inside <ContextMenu>")
  }
  return ctx
}

export interface ContextMenuProps {
  children: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ContextMenu({ children, open: controlledOpen, onOpenChange }: ContextMenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const triggerRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const open = controlledOpen ?? uncontrolledOpen

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) {
        setUncontrolledOpen(next)
      }
      onOpenChange?.(next)
    },
    [controlledOpen, onOpenChange]
  )

  const openAt = useCallback(
    (x: number, y: number) => {
      setPosition({ x, y })
      setOpen(true)
    },
    [setOpen]
  )

  const close = useCallback(
    (restoreFocus = false) => {
      setOpen(false)
      if (restoreFocus) {
        requestAnimationFrame(() => triggerRef.current?.focus())
      }
    },
    [setOpen]
  )

  return (
    <ContextMenuContext.Provider value={{ open, position, openAt, close, triggerRef, contentRef }}>
      {children}
    </ContextMenuContext.Provider>
  )
}

export interface ContextMenuTriggerProps extends ComponentProps<"div"> {
  disabled?: boolean
}

export function ContextMenuTrigger({
  children,
  className,
  disabled = false,
  onContextMenu,
  onKeyDown,
  onTouchStart,
  onTouchEnd,
  onTouchMove,
  ...props
}: ContextMenuTriggerProps) {
  const { openAt, triggerRef } = useContextMenu()
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function clearTimer() {
    if (longPressTimer.current !== null) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  useEffect(() => clearTimer, [])

  return (
    <div
      ref={triggerRef}
      data-slot="context-menu-trigger"
      tabIndex={disabled ? undefined : 0}
      className={cn(
        "inline-block w-fit outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50",
        className
      )}
      onContextMenu={(e) => {
        onContextMenu?.(e)
        if (disabled) return
        e.preventDefault()
        e.stopPropagation()
        openAt(e.clientX, e.clientY)
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (disabled) return
        if ((e.shiftKey && e.key === "F10") || e.key === "ContextMenu") {
          e.preventDefault()
          const rect = e.currentTarget.getBoundingClientRect()
          openAt(rect.left + rect.width / 2, rect.top + rect.height / 2)
        }
      }}
      onTouchStart={(e) => {
        onTouchStart?.(e)
        if (disabled) return
        const touch = e.touches[0]
        if (!touch) return
        const x = touch.clientX
        const y = touch.clientY
        clearTimer()
        longPressTimer.current = setTimeout(() => {
          openAt(x, y)
        }, 500)
      }}
      onTouchEnd={(e) => {
        onTouchEnd?.(e)
        clearTimer()
      }}
      onTouchMove={(e) => {
        onTouchMove?.(e)
        clearTimer()
      }}
      {...props}
    >
      {children}
    </div>
  )
}

export function ContextMenuContent({
  children,
  className,
  onKeyDown,
  style,
  ...props
}: ComponentProps<"div">) {
  const { open, position, close, triggerRef, contentRef } = useContextMenu()
  const [coords, setCoords] = useState(position)

  useIsomorphicLayoutEffect(() => {
    if (!open) return
    const el = contentRef.current
    if (!el) {
      setCoords(position)
      return
    }
    const rect = el.getBoundingClientRect()
    const vw = window.innerWidth || 1024
    const vh = window.innerHeight || 768
    let x = position.x
    let y = position.y
    if (x + rect.width > vw && rect.width > 0) {
      x = Math.max(8, x - rect.width)
    }
    if (y + rect.height > vh && rect.height > 0) {
      y = Math.max(8, y - rect.height)
    }
    setCoords({ x, y })
  }, [open, position, contentRef])

  useEffect(() => {
    if (!open) return
    contentRef.current?.querySelector<HTMLElement>("[role='menuitem']:not([aria-disabled='true'])")?.focus()
  }, [open, contentRef])

  useEffect(() => {
    if (!open) return

    function handleOutside(e: globalThis.MouseEvent) {
      if (contentRef.current && !contentRef.current.contains(e.target as Node)) {
        close(false)
      }
    }
    // Window capture runs first, so a dialog underneath never sees the Escape that closes this menu.
    function handleEscape(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        close(true)
      }
    }

    document.addEventListener("mousedown", handleOutside)
    window.addEventListener("keydown", handleEscape, true)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      window.removeEventListener("keydown", handleEscape, true)
    }
  }, [open, close, contentRef])

  if (!open) return null

  function handleMenuKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e)
    const el = contentRef.current
    if (!el) return
    if (e.key === "Tab") {
      // Focus the trigger without cancelling, so the browser's Tab moves on from there, not from the portal.
      triggerRef.current?.focus()
      close(false)
      return
    }
    const items = Array.from(el.querySelectorAll<HTMLElement>("[role='menuitem']:not([aria-disabled='true'])"))
    if (items.length === 0) return
    const index = items.indexOf(document.activeElement as HTMLElement)

    if (e.key === "ArrowDown") {
      e.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (e.key === "Home") {
      e.preventDefault()
      items[0]?.focus()
    } else if (e.key === "End") {
      e.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  const menu = (
    <div
      ref={contentRef}
      data-slot="context-menu-content"
      role="menu"
      tabIndex={-1}
      onKeyDown={handleMenuKeyDown}
      style={{ position: "fixed", left: coords.x, top: coords.y, zIndex: 50, ...style }}
      className={cn(
        "min-w-36 max-w-xs overflow-x-hidden overflow-y-auto rounded-(--ui-radius-popup) border border-border bg-popover p-(--ui-menu-padding) text-popover-foreground shadow-(--ui-shadow-popup) outline-hidden",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )

  return typeof document !== "undefined" ? createPortal(menu, document.body) : menu
}

export interface ContextMenuItemProps {
  children?: ReactNode
  value?: string
  disabled?: boolean
  href?: string
  render?: ReactElement<Record<string, unknown>>
  prefix?: ReactNode
  suffix?: ReactNode
  variant?: "default" | "destructive"
  destructive?: boolean
  onClick?: (event: MouseEvent<HTMLElement>) => void
  onSelect?: (value?: string) => void
  className?: string
}

export function ContextMenuItem({
  children,
  value,
  disabled = false,
  href,
  render,
  prefix,
  suffix,
  variant = "default",
  destructive = false,
  onClick,
  onSelect,
  className,
}: ContextMenuItemProps) {
  const { close, triggerRef } = useContextMenu()
  const isDestructive = destructive || variant === "destructive"

  const itemClass = cn(
    "relative flex h-(--ui-select-item-height) w-full min-w-0 cursor-default items-center gap-1.5 rounded-(--ui-menu-item-radius) px-1.5 py-1 text-left text-(length:--ui-select-item-size) leading-5 outline-hidden select-none",
    "hover:bg-(--ui-select-highlight) hover:text-(color:--ui-select-highlight-fg) focus-visible:bg-(--ui-select-highlight) focus-visible:text-(color:--ui-select-highlight-fg)",
    isDestructive && "text-destructive hover:bg-destructive/10 hover:text-destructive focus-visible:bg-destructive/10 focus-visible:text-destructive",
    disabled && "pointer-events-none opacity-50",
    className
  )

  function handleActivate(e: MouseEvent<HTMLElement>) {
    if (disabled) {
      e.preventDefault()
      return
    }
    // Before the callbacks: a dialog they open then remembers the trigger as where to return focus.
    if (!(e.currentTarget instanceof HTMLAnchorElement)) triggerRef.current?.focus()
    onClick?.(e)
    onSelect?.(value)
    close(false)
  }

  const inner = (
    <>
      {prefix ? (
        <span className="shrink-0 text-muted-foreground [&_svg]:size-4" aria-hidden="true">
          {prefix}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {suffix ? (
        <span className="ml-auto shrink-0 text-muted-foreground [&_svg]:size-4" aria-hidden="true">
          {suffix}
        </span>
      ) : null}
    </>
  )

  if (render && isValidElement(render)) {
    return cloneElement(render, {
      role: "menuitem",
      "data-slot": "context-menu-item",
      "aria-disabled": disabled || undefined,
      tabIndex: disabled ? -1 : 0,
      className: cn(itemClass, typeof render.props.className === "string" ? render.props.className : undefined),
      onClick: handleActivate,
      children: inner,
    })
  }

  if (href !== undefined) {
    if (disabled) {
      return (
        <span data-slot="context-menu-item" role="menuitem" aria-disabled="true" className={itemClass}>
          {inner}
        </span>
      )
    }
    return (
      <a data-slot="context-menu-item" role="menuitem" href={href} onClick={handleActivate} className={itemClass}>
        {inner}
      </a>
    )
  }

  return (
    <button
      type="button"
      data-slot="context-menu-item"
      role="menuitem"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={handleActivate}
      className={itemClass}
    >
      {inner}
    </button>
  )
}

export function ContextMenuSeparator({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="context-menu-separator" role="separator" className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />
}

export function ContextMenuGroup({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="context-menu-group" role="group" className={cn("grid gap-0.5", className)} {...props} />
}

export function ContextMenuLabel({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="context-menu-label" className={cn("px-1.5 py-1 text-xs font-medium text-muted-foreground", className)} {...props} />
}

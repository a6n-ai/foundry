"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react"
import { renderElement } from "@ui-sdk/react/primitive"
import { cn } from "../cn"

export type ContextCardSide = "top" | "bottom" | "left" | "right"
export type ContextCardAlign = "start" | "center" | "end"

export type ContextCardTriggerProps = {
  content: ReactNode
  children?: ReactNode
  side?: ContextCardSide
  align?: ContextCardAlign
  render?: ReactElement
  openDelay?: number
  closeDelay?: number
  className?: string
  contentClassName?: string
}

const positionClasses: Record<ContextCardSide, Record<ContextCardAlign, string>> = {
  top: {
    start: "bottom-full left-0 mb-2",
    center: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    end: "bottom-full right-0 mb-2",
  },
  bottom: {
    start: "top-full left-0 mt-2",
    center: "top-full left-1/2 -translate-x-1/2 mt-2",
    end: "top-full right-0 mt-2",
  },
  left: {
    start: "right-full top-0 mr-2",
    center: "right-full top-1/2 -translate-y-1/2 mr-2",
    end: "right-full bottom-0 mr-2",
  },
  right: {
    start: "left-full top-0 ml-2",
    center: "left-full top-1/2 -translate-y-1/2 ml-2",
    end: "left-full bottom-0 ml-2",
  },
}

export function ContextCardTrigger({
  content,
  children,
  side = "top",
  align = "center",
  render,
  openDelay = 150,
  closeDelay = 100,
  className,
  contentClassName,
}: ContextCardTriggerProps) {
  const [open, setOpen] = useState(false)
  const cardId = useId()
  const containerRef = useRef<HTMLSpanElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function clearTimers() {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  useEffect(() => clearTimers, [])

  // A hover-opened card has no focus inside, so Escape must be heard on the document.
  useEffect(() => {
    if (!open) return
    function dismiss(e: KeyboardEvent) {
      if (e.key !== "Escape") return
      clearTimers()
      setOpen(false)
    }
    document.addEventListener("keydown", dismiss)
    return () => document.removeEventListener("keydown", dismiss)
  }, [open])

  function scheduleOpen() {
    clearTimers()
    openTimerRef.current = setTimeout(() => setOpen(true), openDelay)
  }

  function scheduleClose() {
    clearTimers()
    closeTimerRef.current = setTimeout(() => setOpen(false), closeDelay)
  }

  const triggerProps = {
    ref: triggerRef,
    "aria-expanded": open,
    "aria-controls": open ? cardId : undefined,
    tabIndex: render ? undefined : 0,
    className: cn(
      "inline-flex items-center",
      !render && "outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring",
      className
    ),
    children,
  }

  return (
    <span
      ref={containerRef}
      data-slot="context-card-trigger"
      className="relative inline-flex"
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
      onFocus={() => {
        clearTimers()
        setOpen(true)
      }}
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
          clearTimers()
          setOpen(false)
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault()
          e.stopPropagation()
          // Focus first: it fires onFocus, which opens; the close has to be last.
          triggerRef.current?.focus()
          clearTimers()
          setOpen(false)
        }
      }}
    >
      {renderElement("div", triggerProps, render)}
      {open ? (
        <div
          id={cardId}
          role="region"
          data-slot="context-card"
          data-side={side}
          data-align={align}
          className={cn(
            "absolute z-50 w-max max-w-xs rounded-(--ui-radius-popup) border border-border bg-popover p-(--ui-popup-padding) text-sm text-popover-foreground",
            positionClasses[side][align],
            contentClassName
          )}
        >
          {content}
        </div>
      ) : null}
    </span>
  )
}

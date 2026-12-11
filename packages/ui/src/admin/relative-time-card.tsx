"use client"

import type { ReactNode } from "react"
import { cn } from "../cn"
import {
  ContextCardTrigger,
  type ContextCardAlign,
  type ContextCardSide,
} from "./context-card"

export type RelativeTimeCardProps = {
  date: Date | number | string
  side?: ContextCardSide
  align?: ContextCardAlign
  children?: ReactNode
  className?: string
}

export function formatRelativeTime(target: Date, now: Date = new Date()): string {
  const diffSeconds = Math.floor((now.getTime() - target.getTime()) / 1000)
  if (diffSeconds < 60) return "Just now"
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`
  if (diffSeconds < 172800) return "Yesterday"
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(target)
}

function formatUtc(target: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(target)
}

function formatLocal(target: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(target)
}

export function RelativeTimeCard({
  date,
  side = "top",
  align = "center",
  children,
  className,
}: RelativeTimeCardProps) {
  const dateObj = date instanceof Date ? date : new Date(date)
  const valid = !Number.isNaN(dateObj.getTime())
  const iso = valid ? dateObj.toISOString() : ""
  const relativeLabel = valid ? formatRelativeTime(dateObj) : "—"

  const content = valid ? (
    <div className="grid gap-1.5 text-xs">
      <div className="flex items-center justify-between gap-4">
        <span className="font-medium text-muted-foreground">UTC</span>
        <span className="font-mono tabular-nums text-foreground">{formatUtc(dateObj)}</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="font-medium text-muted-foreground">Local</span>
        <span className="font-mono tabular-nums text-foreground">{formatLocal(dateObj)}</span>
      </div>
    </div>
  ) : (
    <span className="text-xs text-muted-foreground">Invalid date</span>
  )

  return (
    <ContextCardTrigger side={side} align={align} content={content}>
      {children ?? (
        <time
          data-slot="relative-time"
          dateTime={iso || undefined}
          className={cn(
            "cursor-default tabular-nums underline decoration-dotted underline-offset-4",
            className
          )}
        >
          {relativeLabel}
        </time>
      )}
    </ContextCardTrigger>
  )
}

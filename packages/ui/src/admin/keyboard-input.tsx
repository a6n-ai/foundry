import * as React from "react"
import { cn } from "../cn"
import { Kbd as BaseKbd } from "../kbd"

export type KbdProps = React.ComponentProps<typeof BaseKbd> & {
  meta?: boolean
  shift?: boolean
  alt?: boolean
  ctrl?: boolean
  small?: boolean
}

function isNonMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false
  const platform = navigator.platform || navigator.userAgent || ""
  return /win|linux/i.test(platform)
}

export function Kbd({
  meta,
  shift,
  alt,
  ctrl,
  small,
  className,
  children,
  ...props
}: KbdProps) {
  const parts: string[] = []
  if (meta) parts.push(isNonMacPlatform() ? "Ctrl" : "⌘")
  if (ctrl) parts.push("⌃")
  if (alt) parts.push("⌥")
  if (shift) parts.push("⇧")

  return (
    <BaseKbd
      data-size={small ? "small" : "default"}
      className={cn(
        "border border-border bg-muted text-muted-foreground",
        small && "h-4 min-w-4 px-1 text-[11px]",
        className
      )}
      {...props}
    >
      {parts.length > 0 ? <span>{parts.join(" ")}</span> : null}
      {children}
    </BaseKbd>
  )
}

import { ChevronLeftIcon, ChevronRightIcon, LockIcon } from "lucide-react"
import type { ComponentProps } from "react"

import { cn } from "../cn"

export interface BrowserProps extends ComponentProps<"div"> {
  address?: string
  variant?: "light" | "dark"
}

function middleTruncate(text: string, maxLength = 52): string {
  if (text.length <= maxLength) return text
  const head = Math.ceil((maxLength - 1) * 0.6)
  const tail = Math.floor((maxLength - 1) * 0.4)
  return `${text.slice(0, head)}…${text.slice(text.length - tail)}`
}

export function BrowserDots({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="browser-dots" aria-hidden="true" className={cn("flex shrink-0 items-center gap-1.5", className)} {...props}>
      <span className="size-2.5 rounded-full border border-border bg-muted" />
      <span className="size-2.5 rounded-full border border-border bg-muted" />
      <span className="size-2.5 rounded-full border border-border bg-muted" />
    </div>
  )
}

export function BrowserControls({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="browser-controls" aria-hidden="true" className={cn("flex shrink-0 items-center gap-1 text-muted-foreground", className)} {...props}>
      <ChevronLeftIcon className="size-3.5" />
      <ChevronRightIcon className="size-3.5" />
    </div>
  )
}

export function BrowserAddressBar({ address, className, ...props }: ComponentProps<"div"> & { address: string }) {
  return (
    <div
      data-slot="browser-address-bar"
      aria-hidden="true"
      className={cn(
        "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-(--ui-radius-control) border border-border bg-muted/50 px-2.5 py-1 font-mono text-xs text-muted-foreground",
        className
      )}
      {...props}
    >
      <LockIcon className="size-3 shrink-0" />
      <span className="min-w-0 truncate">{middleTruncate(address)}</span>
    </div>
  )
}

export function Browser({ address, variant, children, className, ...props }: BrowserProps) {
  return (
    <div
      data-slot="browser"
      data-variant={variant}
      className={cn(
        "min-w-0 overflow-hidden rounded-(--ui-radius-card) border border-border bg-card text-card-foreground",
        variant === "dark" && "dark bg-background text-foreground",
        className
      )}
      {...props}
    >
      <div aria-hidden="true" className="flex min-w-0 items-center gap-3 border-b border-border bg-muted/30 px-3 py-2">
        <BrowserDots />
        <BrowserControls />
        {address ? <BrowserAddressBar address={address} /> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

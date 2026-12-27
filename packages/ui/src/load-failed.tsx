"use client"

import * as React from "react"

import { Button } from "./button"
import { cn } from "./cn"
import { showError } from "./toast"

/**
 * Stands where data would be when it could not load, so the page is never blank once the toast is gone.
 * With a `message` it also shows that toast itself.
 */
export function LoadFailed({ message, onRetry, className }: { message?: string; onRetry?: () => void; className?: string }) {
  React.useEffect(() => showError(message), [message])
  return (
    <div data-slot="load-failed" className={cn("flex flex-wrap items-center gap-3 text-sm text-muted-foreground", className)}>
      <span>{message ?? "Could not load this."}</span>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  )
}

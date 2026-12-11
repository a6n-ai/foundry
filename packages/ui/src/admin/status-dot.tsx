import type { ComponentProps } from "react"

import { cn } from "../cn"

export type StatusDotState = "QUEUED" | "BUILDING" | "READY" | "ERROR" | "CANCELED" | "DELETED"

export interface StatusDotProps extends ComponentProps<"span"> {
  state: StatusDotState
  label?: boolean | string
  titlePrefix?: string
}

const STATE_META: Record<StatusDotState, { label: string; message: string; tone: string; animated: boolean }> = {
  QUEUED: { label: "Queued", message: "is queued", tone: "[--dot-tone:var(--muted-foreground)]", animated: true },
  BUILDING: { label: "Building", message: "is building", tone: "[--dot-tone:var(--warning,var(--foreground))]", animated: true },
  READY: { label: "Ready", message: "is ready", tone: "[--dot-tone:var(--success,var(--foreground))]", animated: false },
  ERROR: { label: "Error", message: "has errored", tone: "[--dot-tone:var(--destructive)]", animated: false },
  CANCELED: { label: "Canceled", message: "was canceled", tone: "[--dot-tone:var(--muted-foreground)]", animated: false },
  DELETED: { label: "Deleted", message: "was deleted", tone: "[--dot-tone:var(--muted-foreground)]", animated: false },
}

export function StatusDot({
  state,
  label = false,
  titlePrefix = "This deployment",
  className,
  title,
  "aria-hidden": ariaHidden,
  "aria-label": ariaLabel,
  ...props
}: StatusDotProps) {
  const meta = STATE_META[state]
  const composedTitle = title ?? `${titlePrefix} ${meta.message}`
  const hidden = ariaHidden === true || ariaHidden === "true"
  const visibleLabel = typeof label === "string" ? label : label ? meta.label : null

  return (
    <span
      data-slot="status-dot"
      data-state={state}
      title={composedTitle}
      aria-hidden={ariaHidden}
      role={hidden ? undefined : "status"}
      aria-label={hidden ? undefined : (ariaLabel ?? composedTitle)}
      className={cn("inline-flex min-w-0 items-center gap-2", meta.tone, className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2.5 shrink-0 rounded-full bg-(--dot-tone)",
          meta.animated && "animate-pulse motion-reduce:animate-none"
        )}
      />
      {visibleLabel ? <span className="truncate text-sm text-foreground">{visibleLabel}</span> : null}
    </span>
  )
}

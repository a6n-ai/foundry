"use client"

import * as React from "react"
import { CircleCheckIcon, CircleXIcon, TriangleAlertIcon } from "lucide-react"
import { cn } from "../cn"
import { Tooltip as BaseTooltip, TooltipContent, TooltipTrigger } from "../tooltip"

export type TooltipPosition = "top" | "bottom" | "left" | "right"
export type TooltipBoxAlign = "left" | "center" | "right"
export type TooltipType = "default" | "success" | "error" | "warning" | "violet"

const ALIGN_MAP: Record<TooltipBoxAlign, "start" | "center" | "end"> = {
  left: "start",
  center: "center",
  right: "end",
}

// `violet` uses `--primary`.
const TYPE_CLASSES: Record<TooltipType, string> = {
  default: "",
  success: "bg-(--success,var(--foreground)) text-background [&_[data-slot=tooltip-arrow]]:bg-(--success,var(--foreground))",
  error: "bg-destructive text-background [&_[data-slot=tooltip-arrow]]:bg-destructive",
  warning: "bg-(--warning,var(--foreground)) text-background [&_[data-slot=tooltip-arrow]]:bg-(--warning,var(--foreground))",
  violet: "bg-primary text-primary-foreground [&_[data-slot=tooltip-arrow]]:bg-primary",
}

const TYPE_ICONS: Partial<Record<TooltipType, { Icon: typeof CircleCheckIcon; word: string }>> = {
  success: { Icon: CircleCheckIcon, word: "Success" },
  error: { Icon: CircleXIcon, word: "Error" },
  warning: { Icon: TriangleAlertIcon, word: "Warning" },
}

// A plain span child would never get keyboard focus. Checked on the DOM node so it covers components too.
function makeFocusable(element: HTMLElement | null) {
  if (element && element.tabIndex < 0 && !element.hasAttribute("tabindex")) element.tabIndex = 0
}

export type TooltipProps = {
  text?: React.ReactNode
  position?: TooltipPosition
  boxAlign?: TooltipBoxAlign
  delay?: boolean | number
  type?: TooltipType
  tip?: boolean
  center?: boolean
  desktopOnly?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: React.ComponentProps<typeof BaseTooltip>["onOpenChange"]
  className?: string
  children: React.ReactNode
}

export function Tooltip({
  text,
  position = "top",
  boxAlign = "center",
  delay = true,
  type = "default",
  tip = true,
  center = true,
  desktopOnly: _desktopOnly,
  open,
  defaultOpen,
  onOpenChange,
  className,
  children,
}: TooltipProps) {
  if (text === undefined || text === null) {
    return <>{children}</>
  }

  const status = TYPE_ICONS[type]
  const delayMs = typeof delay === "number" ? delay : delay ? 150 : 0
  const isEl = React.isValidElement(children)
  const triggerRender = isEl ? (
    children
  ) : (
    <span tabIndex={0} className={cn("inline-flex items-center outline-none", className)} />
  )

  return (
    <BaseTooltip delay={delayMs} open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {isEl ? (
        <TooltipTrigger ref={makeFocusable} render={triggerRender} className={className} />
      ) : (
        <TooltipTrigger render={triggerRender}>{children}</TooltipTrigger>
      )}
      <TooltipContent
        side={position}
        align={ALIGN_MAP[boxAlign]}
        data-type={type}
        className={cn(
          center ? "text-center" : "text-left",
          !tip && "[&_[data-slot=tooltip-arrow]]:hidden",
          TYPE_CLASSES[type]
        )}
      >
        {status ? (
          <>
            <status.Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">{status.word}: </span>
          </>
        ) : null}
        {text}
      </TooltipContent>
    </BaseTooltip>
  )
}

export { TooltipContent, TooltipTrigger }

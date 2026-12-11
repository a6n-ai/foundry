"use client"

import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react"
import { Children, createContext, isValidElement, useContext, type ComponentProps, type ReactNode } from "react"

import { cn } from "../cn"

const VARIANTS = {
  default: { Icon: InfoIcon, word: null, tone: "[--note-tone:var(--muted-foreground)]" },
  secondary: { Icon: InfoIcon, word: null, tone: "text-muted-foreground [--note-tone:var(--muted-foreground)]" },
  success: { Icon: CircleCheckIcon, word: "Success", tone: "[--note-tone:var(--success,var(--foreground))]" },
  warning: { Icon: TriangleAlertIcon, word: "Warning", tone: "[--note-tone:var(--warning,var(--foreground))]" },
  error: { Icon: CircleAlertIcon, word: "Error", tone: "[--note-tone:var(--destructive)]" },
}

const Disabled = createContext(false)

export function Note({
  variant = "default",
  size,
  fill = false,
  disabled = false,
  icon,
  action,
  children,
  className,
  ...props
}: ComponentProps<"div"> & {
  variant?: keyof typeof VARIANTS
  size?: "small"
  fill?: boolean
  disabled?: boolean
  icon?: ReactNode
  action?: ReactNode
}) {
  const { Icon, word, tone } = VARIANTS[variant]
  const composed = Children.toArray(children).some((child) => isValidElement(child) && (child.type === NoteContent || child.type === NoteAction))
  return (
    <Disabled.Provider value={disabled}>
      <div
        data-slot="note"
        role={variant === "error" ? "alert" : "note"}
        className={cn(
          "flex min-w-0 items-center gap-3 rounded-(--ui-radius-card) border border-[color-mix(in_oklab,var(--note-tone)_35%,var(--border))] px-3 py-2.5 text-sm",
          size === "small" && "gap-2 px-2 py-1 text-xs",
          fill && "bg-[color-mix(in_oklab,var(--note-tone)_10%,transparent)]",
          disabled && "opacity-50",
          tone,
          className
        )}
        {...props}
      >
        {icon === null ? null : (
          <span className="flex shrink-0 text-(--note-tone) [&_svg]:size-4" aria-hidden="true">
            {icon ?? <Icon />}
          </span>
        )}
        {word ? <span className="sr-only">{word}: </span> : null}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          {composed ? children : <NoteContent>{children}</NoteContent>}
          {action ? <NoteAction>{action}</NoteAction> : null}
        </div>
      </div>
    </Disabled.Provider>
  )
}

export function NoteContent({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="note-content" className={cn("min-w-0 flex-1 basis-48 wrap-break-word", className)} {...props} />
}

export function NoteAction({ className, ...props }: ComponentProps<"fieldset">) {
  const disabled = useContext(Disabled)
  return <fieldset data-slot="note-action" disabled={disabled} className={cn("ml-auto shrink-0", className)} {...props} />
}

export function NoteLabel({ className, ...props }: ComponentProps<"strong">) {
  return <strong data-slot="note-label" className={cn("mr-1 font-medium", className)} {...props} />
}

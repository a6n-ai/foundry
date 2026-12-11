import type { ComponentProps, ReactNode } from "react"
import { ArrowUpRightIcon, CircleAlertIcon } from "lucide-react"
import { cn } from "../cn"

export type ErrorObject = {
  message?: ReactNode
  action?: string
  link?: string
}

export type ErrorSize = "small" | "medium" | "large"

export type ErrorProps = ComponentProps<"div"> & {
  label?: string | false
  size?: ErrorSize
  error?: ErrorObject | globalThis.Error | string | null
}

const sizeClasses: Record<ErrorSize, string> = {
  small: "text-xs",
  medium: "text-sm",
  large: "text-base",
}

function ErrorBlock({
  label = "Error",
  size = "medium",
  error,
  children,
  className,
  ...props
}: ErrorProps) {
  const errorObj =
    error && typeof error === "object" && !(error instanceof globalThis.Error)
      ? error
      : undefined
  const message =
    children ??
    (error instanceof globalThis.Error
      ? error.message
      : typeof error === "string"
        ? error
        : errorObj?.message)

  return (
    <div
      data-slot="error"
      role="alert"
      aria-live="polite"
      className={cn("flex min-w-0 items-start gap-2 text-destructive", sizeClasses[size], className)}
      {...props}
    >
      <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 break-words">
        {label !== false ? <span className="font-semibold">{label}: </span> : null}
        <span>{message}</span>
        {errorObj?.action && errorObj.link ? (
          <>
            {" "}
            <a
              href={errorObj.link}
              className="inline-flex items-center gap-0.5 font-medium underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring"
            >
              {errorObj.action}
              <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
            </a>
          </>
        ) : null}
      </div>
    </div>
  )
}

export { ErrorBlock as Error }

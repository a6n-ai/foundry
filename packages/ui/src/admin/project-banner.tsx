import type { ReactElement, ReactNode } from "react"
import { Button } from "../button"
import { cn } from "../cn"

export type ProjectBannerVariant = "success" | "warning" | "error" | "gray"

export type ProjectBannerCallToAction = {
  label: string
  href?: string
  onClick?: () => void
  render?: ReactElement
}

export type ProjectBannerProps = {
  icon?: ReactNode
  label: ReactNode
  callToAction?: ProjectBannerCallToAction
  variant?: ProjectBannerVariant
  className?: string
}

const variantClasses: Record<ProjectBannerVariant, string> = {
  gray: "border-border bg-muted/50 text-foreground",
  success:
    "border-(--success,var(--foreground))/30 bg-[color-mix(in_oklch,var(--success,var(--foreground))_12%,transparent)] text-foreground",
  warning:
    "border-(--warning,var(--foreground))/30 bg-[color-mix(in_oklch,var(--warning,var(--foreground))_12%,transparent)] text-foreground",
  error: "border-destructive/30 bg-destructive/10 text-foreground",
}

const iconVariantClasses: Record<ProjectBannerVariant, string> = {
  gray: "text-muted-foreground",
  success: "text-(--success,var(--foreground))",
  warning: "text-(--warning,var(--foreground))",
  error: "text-destructive",
}

export function ProjectBanner({
  icon,
  label,
  callToAction,
  variant = "gray",
  className,
}: ProjectBannerProps) {
  return (
    <div
      data-slot="project-banner"
      data-variant={variant}
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-(--ui-radius-card) border px-4 py-2.5 text-sm",
        variantClasses[variant],
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {icon ? (
          <span
            aria-hidden="true"
            className={cn("shrink-0 [&_svg]:size-4", iconVariantClasses[variant])}
          >
            {icon}
          </span>
        ) : null}
        <div className="min-w-0 flex-1 break-words">{label}</div>
      </div>
      {callToAction ? (
        callToAction.render ? (
          <Button variant="outline" render={callToAction.render} onClick={callToAction.onClick}>
            {callToAction.label}
          </Button>
        ) : callToAction.href ? (
          <Button
            variant="outline"
            render={<a href={callToAction.href} />}
            onClick={callToAction.onClick}
          >
            {callToAction.label}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={callToAction.onClick}>
            {callToAction.label}
          </Button>
        )
      ) : null}
    </div>
  )
}

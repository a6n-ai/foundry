import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "lucide-react"
import { type ComponentProps, isValidElement, type ReactElement, type ReactNode } from "react"

import { Button } from "../button"
import { cn } from "../cn"

export interface BannerButtonConfig {
  href?: string
  content: ReactNode
  onClick?: () => void
  render?: ReactElement
}

export type BannerVariant = "default" | "info" | "warning" | "error" | "success"

export interface BannerProps extends ComponentProps<"div"> {
  button?: BannerButtonConfig | ReactNode
  variant?: BannerVariant
  icon?: ReactNode
  onDismiss?: () => void
}

const VARIANTS: Record<BannerVariant, { Icon: typeof InfoIcon; word: string | null; tone: string }> = {
  default: { Icon: InfoIcon, word: null, tone: "[--banner-tone:var(--foreground)]" },
  info: { Icon: InfoIcon, word: "Info", tone: "[--banner-tone:var(--info,var(--foreground))]" },
  success: { Icon: CircleCheckIcon, word: "Success", tone: "[--banner-tone:var(--success,var(--foreground))]" },
  warning: { Icon: TriangleAlertIcon, word: "Warning", tone: "[--banner-tone:var(--warning,var(--foreground))]" },
  error: { Icon: CircleAlertIcon, word: "Error", tone: "[--banner-tone:var(--destructive)]" },
}

function isBannerButtonConfig(value: BannerProps["button"]): value is BannerButtonConfig {
  return typeof value === "object" && value !== null && !isValidElement(value) && "content" in value
}

export function Banner({
  button,
  variant = "default",
  icon,
  onDismiss,
  children,
  className,
  role,
  ...props
}: BannerProps) {
  const { Icon, word, tone } = VARIANTS[variant]

  let renderedButton: ReactNode = null
  if (button) {
    if (isBannerButtonConfig(button)) {
      if (button.render) {
        renderedButton = (
          <Button variant="outline" render={button.render}>
            {button.content}
          </Button>
        )
      } else if (button.href !== undefined) {
        renderedButton = (
          <Button variant="outline" render={<a href={button.href} />} onClick={button.onClick}>
            {button.content}
          </Button>
        )
      } else {
        renderedButton = (
          <Button type="button" variant="outline" onClick={button.onClick}>
            {button.content}
          </Button>
        )
      }
    } else {
      renderedButton = button
    }
  }

  return (
    <div
      data-slot="banner"
      data-variant={variant}
      role={role ?? (variant === "error" ? "alert" : "region")}
      aria-label={props["aria-label"] ?? (word ? `${word} banner` : "Announcement")}
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5 text-sm text-foreground",
        variant !== "default" && "border-[color-mix(in_oklab,var(--banner-tone)_30%,var(--border))] bg-[color-mix(in_oklab,var(--banner-tone)_8%,transparent)]",
        tone,
        className
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {icon === null ? null : (
          <span className="flex shrink-0 text-(--banner-tone) [&_svg]:size-4" aria-hidden="true">
            {icon ?? <Icon />}
          </span>
        )}
        {word ? <span className="sr-only">{word}: </span> : null}
        <div className="min-w-0 flex-1 wrap-break-word">{children}</div>
      </div>

      {renderedButton || onDismiss ? (
        <div className="flex shrink-0 items-center gap-2">
          {renderedButton}
          {onDismiss ? (
            <Button type="button" variant="ghost" size="icon" aria-label="Dismiss banner" onClick={onDismiss}>
              <XIcon aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

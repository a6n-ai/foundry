import * as React from "react"
import { CircleCheckIcon, TriangleAlertIcon } from "lucide-react"
import { Badge as BaseBadge, badgeVariants as baseBadgeVariants } from "../badge"
import { cn } from "../cn"

export type GeistBadgeVariant =
  | "gray"
  | "blue"
  | "purple"
  | "amber"
  | "red"
  | "pink"
  | "green"
  | "teal"
  | "inverted"
  | "trial"
  | "turbo"
  | "pill"

export type BaseBadgeVariant = NonNullable<React.ComponentProps<typeof BaseBadge>["variant"]>
export type BadgeVariant = GeistBadgeVariant | BaseBadgeVariant
export type BadgeSize = "sm" | "md" | "lg" | "default"
export type BadgeContrast = "high" | "low"

// Monochrome/semantic mapping. Themes define no info, success or warning token yet, so those
// read in foreground; success and warning are told apart by an icon.
const VARIANT_MAP: Record<GeistBadgeVariant, BaseBadgeVariant> = {
  gray: "neutral",
  blue: "neutral",
  purple: "brand",
  amber: "outline",
  red: "danger",
  pink: "brand",
  green: "outline",
  teal: "neutral",
  inverted: "default",
  trial: "brand",
  turbo: "brand",
  pill: "outline",
}

function resolveVariant(variant: BadgeVariant = "gray", contrast: BadgeContrast = "high"): BaseBadgeVariant {
  if (variant === "inverted" && contrast === "low") return "secondary"
  if (variant in VARIANT_MAP) return VARIANT_MAP[variant as GeistBadgeVariant]
  if (variant === "success" || variant === "warning") return "outline"
  if (variant === "info") return "neutral"
  return variant as BaseBadgeVariant
}

const STATUS_ICONS: Partial<Record<BadgeVariant, typeof CircleCheckIcon>> = {
  green: CircleCheckIcon,
  success: CircleCheckIcon,
  amber: TriangleAlertIcon,
  warning: TriangleAlertIcon,
}

function resolveSize(size: BadgeSize = "md"): { base: "default" | "sm"; extra?: string } {
  if (size === "sm") return { base: "sm" }
  if (size === "lg") return { base: "default", extra: "h-6 px-2.5 text-xs" }
  return { base: "default" }
}

export function badgeVariants(options?: {
  variant?: BadgeVariant
  size?: BadgeSize
  contrast?: BadgeContrast
  className?: string
}) {
  const mappedVariant = resolveVariant(options?.variant ?? "gray", options?.contrast ?? "high")
  const mappedSize = resolveSize(options?.size ?? "md")
  return cn(
    baseBadgeVariants({ variant: mappedVariant, size: mappedSize.base }),
    mappedSize.extra,
    options?.variant === "pill" && "rounded-full",
    "min-w-0 transition-none",
    options?.className
  )
}

export type BadgeProps = Omit<React.ComponentProps<"span">, "children"> & {
  variant?: BadgeVariant
  size?: BadgeSize
  contrast?: BadgeContrast
  icon?: React.ReactNode
  asChild?: boolean
  render?: React.ReactElement
  children?: React.ReactNode
}

export function Badge({
  variant = "gray",
  size = "md",
  contrast = "high",
  icon,
  asChild,
  render,
  className,
  children,
  ...props
}: BadgeProps) {
  const mappedVariant = resolveVariant(variant, contrast)
  const mappedSize = resolveSize(size)
  const resolvedRender = asChild && React.isValidElement(children) ? children : render
  const content = asChild && React.isValidElement(children) ? (children.props as { children?: React.ReactNode }).children : children

  const StatusIcon = STATUS_ICONS[variant]
  const glyph = icon ?? (StatusIcon ? <StatusIcon /> : null)
  const iconNode = React.isValidElement<{
    "data-slot"?: string
    "data-glyph"?: string
    "aria-hidden"?: boolean
  }>(glyph)
    ? React.cloneElement(glyph, {
        "data-slot": glyph.props["data-slot"] ?? "icon",
        "aria-hidden": true,
      })
    : glyph

  return (
    <BaseBadge
      variant={mappedVariant}
      size={mappedSize.base}
      render={resolvedRender}
      data-geist-variant={variant}
      data-contrast={contrast}
      className={cn(
        mappedSize.extra,
        variant === "pill" && "rounded-full",
        "min-w-0 transition-none",
        className
      )}
      {...props}
    >
      {iconNode}
      <span data-slot="badge-label" className="min-w-0 truncate">
        {content}
      </span>
    </BaseBadge>
  )
}

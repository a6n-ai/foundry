"use client"

import * as React from "react"
import { Loader2Icon, TriangleAlertIcon } from "lucide-react"
import { Button as BaseButton, buttonVariants as baseButtonVariants } from "../button"
import { cn } from "../cn"

export type GeistButtonVariant = "default" | "secondary" | "tertiary" | "error" | "warning"
export type BaseButtonVariant = NonNullable<React.ComponentProps<typeof BaseButton>["variant"]>
export type ButtonVariant = GeistButtonVariant | BaseButtonVariant

export type GeistButtonSize = "tiny" | "small" | "medium" | "large"
export type BaseButtonSize = NonNullable<React.ComponentProps<typeof BaseButton>["size"]>
export type ButtonSize = GeistButtonSize | BaseButtonSize

export type ButtonShape = "square" | "circle" | "rounded"

const VARIANT_MAP: Record<GeistButtonVariant, { base: BaseButtonVariant; extra?: string }> = {
  default: { base: "default" },
  secondary: { base: "outline" },
  tertiary: { base: "ghost" },
  error: { base: "destructive" },
  warning: {
    base: "outline",
    extra:
      "border-transparent bg-(--warning,var(--foreground)) text-background hover:bg-(--warning,var(--foreground))/90 hover:text-background dark:border-transparent dark:bg-(--warning,var(--foreground)) dark:hover:bg-(--warning,var(--foreground))/90",
  },
}

function resolveVariant(variant?: ButtonVariant): { base: BaseButtonVariant; extra?: string } {
  if (!variant) return { base: "default" }
  if (variant in VARIANT_MAP) return VARIANT_MAP[variant as GeistButtonVariant]
  return { base: variant as BaseButtonVariant }
}

function resolveSize(size?: ButtonSize, svgOnly?: boolean): BaseButtonSize {
  if (svgOnly) {
    if (size === "tiny" || size === "xs" || size === "icon-xs") return "icon-xs"
    if (size === "small" || size === "sm" || size === "icon-sm") return "icon-sm"
    if (size === "large" || size === "lg" || size === "icon-lg") return "icon-lg"
    return "icon"
  }
  if (!size || size === "medium" || size === "default") return "default"
  if (size === "tiny" || size === "xs") return "xs"
  if (size === "small" || size === "sm") return "sm"
  if (size === "large" || size === "lg") return "lg"
  return size
}

export function buttonVariants(options?: {
  variant?: ButtonVariant
  size?: ButtonSize
  shape?: ButtonShape
  svgOnly?: boolean
  fullWidth?: boolean
  className?: string
}) {
  const mappedVariant = resolveVariant(options?.variant)
  const mappedSize = resolveSize(options?.size, options?.svgOnly)
  return cn(
    baseButtonVariants({ variant: mappedVariant.base, size: mappedSize }),
    mappedVariant.extra,
    (options?.shape === "circle" || options?.shape === "rounded") && "rounded-full",
    options?.fullWidth && "w-full",
    "transition-none",
    options?.className
  )
}

export type ButtonProps = Omit<React.ComponentProps<typeof BaseButton>, "variant" | "size" | "type" | "prefix"> & {
  variant?: ButtonVariant
  /** Visual variant alias from Geist; HTML submit/reset belong on `typeName` (or pass standard HTML button type here). */
  type?: GeistButtonVariant | "button" | "submit" | "reset"
  typeName?: "button" | "submit" | "reset"
  size?: ButtonSize
  shape?: ButtonShape
  svgOnly?: boolean
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  loading?: boolean
  /** Accepted for Geist compatibility; admin omits shadows. */
  shadow?: boolean
  fullWidth?: boolean
}

export function Button({
  variant,
  type,
  typeName,
  size,
  shape,
  svgOnly = false,
  prefix: prefixProp,
  suffix,
  loading = false,
  shadow: _shadow,
  fullWidth = false,
  disabled,
  onClick,
  className,
  children,
  render,
  ...props
}: ButtonProps) {
  const isHtmlType = type === "button" || type === "submit" || type === "reset"
  const geistVariant = variant ?? (!isHtmlType ? type : undefined)
  const resolvedVariant = resolveVariant(geistVariant)
  const prefix =
    prefixProp ?? (geistVariant === "warning" && !svgOnly ? <TriangleAlertIcon className="size-4" /> : undefined)
  const resolvedSize = resolveSize(size, svgOnly)
  const htmlType = typeName ?? (isHtmlType ? type : render ? undefined : "button")

  const inner =
    render && children === undefined && !loading && !prefix && !suffix ? undefined : (
      <>
        {loading ? (
          <Loader2Icon className="size-4 animate-spin" aria-hidden="true" data-icon="inline-start" />
        ) : prefix ? (
          <span className="inline-flex shrink-0 items-center" data-icon="inline-start" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        {children !== undefined ? (
          svgOnly ? (
            children
          ) : (
            <span className="min-w-0 truncate">{children}</span>
          )
        ) : null}
        {suffix ? (
          <span className="inline-flex shrink-0 items-center" data-icon="inline-end" aria-hidden="true">
            {suffix}
          </span>
        ) : null}
      </>
    )

  const baseProps = {
    type: htmlType,
    variant: resolvedVariant.base,
    size: resolvedSize,
    disabled,
    "aria-busy": loading || undefined,
    "aria-disabled": loading || disabled || undefined,
    "data-loading": loading ? "" : undefined,
    render,
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      if (loading || disabled) {
        event.preventDefault()
        return
      }
      onClick?.(event)
    },
    className: cn(
      resolvedVariant.extra,
      (shape === "circle" || shape === "rounded") && "rounded-full",
      fullWidth && "w-full",
      loading && "cursor-wait opacity-75",
      "min-w-0 transition-none",
      className
    ),
    ...props,
  }

  if (inner === undefined) return <BaseButton {...baseProps} />
  return <BaseButton {...baseProps}>{inner}</BaseButton>
}

export type ButtonLinkProps = Omit<ButtonProps, "typeName" | "type"> & {
  href?: string
  target?: string
  rel?: string
  link?: React.ReactElement
  type?: GeistButtonVariant
}

export function ButtonLink({
  href,
  target,
  rel,
  link,
  render,
  ...props
}: ButtonLinkProps) {
  const element = link ?? render ?? <a href={href ?? "#"} target={target} rel={rel} />
  return <Button render={element} {...props} />
}

export type CustomButtonColorSet = {
  foreground?: string
  background?: string
  border?: string
}

export type CustomButtonProps = ButtonProps & {
  normal?: CustomButtonColorSet
  hover?: CustomButtonColorSet
  active?: CustomButtonColorSet
  width?: number | string
}

// Monochrome admin kit ignores raw custom color sets and uses semantic button tokens.
export function CustomButton({
  normal: _normal,
  hover: _hover,
  active: _active,
  width,
  style,
  ...props
}: CustomButtonProps) {
  return (
    <Button
      style={width !== undefined ? { width, ...style } : style}
      {...props}
    />
  )
}

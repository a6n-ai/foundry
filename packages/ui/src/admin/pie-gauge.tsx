import type { ComponentProps } from "react"

import { cn } from "../cn"

export interface PieGaugeProps extends Omit<ComponentProps<"svg">, "color"> {
  value: number
  size?: number
  color?: string
}

const TOKEN_COLORS: Record<string, string> = {
  blue: "var(--info, currentColor)",
  amber: "var(--warning, currentColor)",
  yellow: "var(--warning, currentColor)",
  red: "var(--destructive, currentColor)",
  green: "var(--success, currentColor)",
  teal: "var(--success, currentColor)",
  gray: "var(--muted-foreground, currentColor)",
}

function resolveColor(color?: string): string | undefined {
  if (!color) return undefined
  if (color.startsWith("var(") || color.startsWith("#") || color.startsWith("rgb") || color.startsWith("oklch") || color === "currentColor") {
    return color
  }
  const family = color.split("-")[0]
  return TOKEN_COLORS[family] ?? "currentColor"
}

export function PieGauge({
  value,
  size = 16,
  width,
  height,
  color,
  className,
  style,
  "aria-hidden": ariaHidden,
  "aria-label": ariaLabel,
  ...props
}: PieGaugeProps) {
  const clamped = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
  const r = 2.75
  const circumference = 2 * Math.PI * r
  const offset = circumference * (1 - clamped / 100)
  const resolvedColor = resolveColor(color)
  const hidden = ariaHidden === true || ariaHidden === "true"

  return (
    <svg
      data-slot="pie-gauge"
      data-value={clamped}
      viewBox="0 0 16 16"
      width={width ?? size}
      height={height ?? size}
      aria-hidden={ariaHidden}
      role={hidden ? undefined : "meter"}
      aria-valuemin={hidden ? undefined : 0}
      aria-valuemax={hidden ? undefined : 100}
      aria-valuenow={hidden ? undefined : clamped}
      aria-label={hidden ? undefined : (ariaLabel ?? `${clamped}%`)}
      className={cn("inline-block shrink-0", className)}
      style={resolvedColor ? { color: resolvedColor, ...style } : style}
      {...props}
    >
      <circle cx="8" cy="8" r="6.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {clamped > 0 ? (
        <circle
          cx="8"
          cy="8"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={r * 2}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 8 8)"
        />
      ) : null}
    </svg>
  )
}

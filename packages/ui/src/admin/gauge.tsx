import type { ComponentProps, ReactNode } from "react"
import { cn } from "../cn"

export type GaugeSize = "tiny" | "small" | "medium" | "large"

export type GaugeColors =
  | { primary?: string; secondary?: string }
  | Record<string, string>

export type GaugeProps = Omit<ComponentProps<"div">, "children"> & {
  value: number
  size?: GaugeSize
  showValue?: boolean
  colors?: GaugeColors
  arcPriority?: "primary" | "equal"
  arc?: "primary" | "equal"
  indeterminate?: boolean
  children?: ReactNode
}

const sizeConfig: Record<GaugeSize, { px: number; stroke: number; textClass: string }> = {
  tiny: { px: 20, stroke: 2.5, textClass: "text-[8px] font-medium" },
  small: { px: 32, stroke: 3, textClass: "text-[11px] font-medium" },
  medium: { px: 64, stroke: 6, textClass: "text-sm font-medium" },
  large: { px: 128, stroke: 10, textClass: "text-2xl font-semibold" },
}

function defaultStrokeColor(value: number): string {
  if (value < 33) return "var(--destructive)"
  if (value < 67) return "var(--warning,var(--foreground))"
  return "var(--success,var(--foreground))"
}

function resolveGaugeColors(
  colors: GaugeColors | undefined,
  value: number
): { primary: string; secondary: string } {
  const defaultSecondary = "color-mix(in oklab, var(--muted-foreground) 22%, transparent)"
  if (!colors) {
    return { primary: defaultStrokeColor(value), secondary: defaultSecondary }
  }
  if ("primary" in colors || "secondary" in colors) {
    return {
      primary: colors.primary ?? defaultStrokeColor(value),
      secondary: colors.secondary ?? defaultSecondary,
    }
  }
  const thresholds = Object.entries(colors)
    .map(([k, v]) => [Number(k), v] as const)
    .filter(([k]) => !Number.isNaN(k))
    .sort((a, b) => a[0] - b[0])

  let matched = defaultStrokeColor(value)
  for (const [threshold, color] of thresholds) {
    if (value >= threshold) matched = color
  }
  return { primary: matched, secondary: defaultSecondary }
}

export function Gauge({
  value,
  size = "medium",
  showValue = false,
  colors,
  arcPriority,
  arc,
  indeterminate = false,
  children,
  className,
  ...props
}: GaugeProps) {
  const clamped = Math.min(Math.max(value, 0), 100)
  const { px, stroke, textClass } = sizeConfig[size]
  const radius = 50 - stroke
  const circumference = 2 * Math.PI * radius
  const effectiveArc = arcPriority ?? arc ?? "primary"
  const { primary, secondary } = resolveGaugeColors(colors, clamped)

  const filledLength = indeterminate
    ? circumference * 0.25
    : effectiveArc === "equal"
      ? (clamped / 100) * circumference
      : (clamped / 100) * circumference

  const primaryOffset = circumference - filledLength

  return (
    <div
      data-slot="gauge"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : clamped}
      style={{ width: px, height: px }}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      {...props}
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className={cn("size-full -rotate-90", indeterminate && "animate-spin motion-reduce:animate-none")}
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={secondary}
          strokeWidth={stroke}
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={primary}
          strokeWidth={stroke}
          strokeLinecap={effectiveArc === "equal" ? "butt" : "round"}
          strokeDasharray={circumference}
          strokeDashoffset={primaryOffset}
        />
      </svg>
      {children ? (
        <span className="absolute inset-0 flex items-center justify-center">{children}</span>
      ) : showValue && !indeterminate ? (
        <span className={cn("absolute inset-0 flex items-center justify-center tabular-nums text-foreground", textClass)}>
          {Math.round(clamped)}
        </span>
      ) : null}
    </div>
  )
}

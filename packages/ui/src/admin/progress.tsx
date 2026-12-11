import type { ComponentProps } from "react"
import { cn } from "../cn"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"

export type ProgressType = "default" | "secondary" | "success" | "error" | "warning"

export type ProgressStop = {
  value: number
  tooltip?: string
  ariaLabel?: string
}

export type ProgressProps = Omit<ComponentProps<"div">, "children"> & {
  value: number
  max?: number
  type?: ProgressType
  colors?: Record<number, string>
  stops?: ProgressStop[]
  width?: number | string
  height?: number | string
}

const typeBarClasses: Record<ProgressType, string> = {
  default: "bg-foreground",
  secondary: "bg-muted-foreground",
  success: "bg-(--success,var(--foreground))",
  error: "bg-(--destructive)",
  warning: "bg-(--warning,var(--foreground))",
}

function resolveDynamicColor(colors: Record<number, string> | undefined, percent: number): string | undefined {
  if (!colors) return undefined
  const entries = Object.entries(colors)
    .map(([threshold, color]) => [Number(threshold), color] as const)
    .filter(([threshold]) => !Number.isNaN(threshold))
    .sort((a, b) => a[0] - b[0])

  let matched: string | undefined
  for (const [threshold, color] of entries) {
    if (percent >= threshold) matched = color
  }
  return matched
}

const typeWords: Partial<Record<ProgressType, string>> = { success: "Success", warning: "Warning", error: "Error" }

export function Progress({
  value,
  max = 100,
  type = "default",
  colors,
  stops,
  width,
  height = 10,
  className,
  style,
  ...props
}: ProgressProps) {
  const safeMax = max > 0 ? max : 100
  const clamped = Math.min(Math.max(value, 0), safeMax)
  const percent = (clamped / safeMax) * 100
  const dynamicColor = resolveDynamicColor(colors, percent)

  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      aria-valuetext={typeWords[type] && `${Math.round(percent)}%, ${typeWords[type]}`}
      style={{
        width: width ?? "100%",
        height,
        ...style,
      }}
      className={cn("relative w-full min-w-0 rounded-full bg-muted", className)}
      {...props}
    >
      <div className="size-full overflow-hidden rounded-full">
        <div
          data-slot="progress-indicator"
          style={{
            width: `${percent}%`,
            ...(dynamicColor ? { backgroundColor: dynamicColor } : undefined),
          }}
          className={cn("h-full rounded-full", !dynamicColor && typeBarClasses[type])}
        />
      </div>
      {stops?.map((stop) => {
        const stopPercent = Math.min(Math.max((stop.value / safeMax) * 100, 0), 100)
        const marker = (
          <button
            type="button"
            aria-label={stop.ariaLabel ?? stop.tooltip ?? `${stop.value}`}
            style={{ left: `${stopPercent}%` }}
            className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-background bg-foreground outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring"
          />
        )

        if (!stop.tooltip) {
          return <span key={stop.value}>{marker}</span>
        }

        return (
          <Tooltip key={stop.value}>
            <TooltipTrigger render={marker} />
            <TooltipContent>{stop.tooltip}</TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}

import type { ComponentProps } from "react"
import { cn } from "../cn"

export type SpinnerSize = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl"

const sizeClasses: Record<SpinnerSize, string> = {
  sm: "size-3",
  md: "size-4",
  lg: "size-5",
  xl: "size-6",
  "2xl": "size-8",
  "3xl": "size-10",
  "4xl": "size-12",
}

const SPOKES = Array.from({ length: 8 }, (_, index) => index)

export type SpinnerProps = ComponentProps<"span"> & {
  size?: SpinnerSize | number
}

export function Spinner({ size = "md", className, style, ...props }: SpinnerProps) {
  const isNumeric = typeof size === "number"
  const hidden = props["aria-hidden"] === true || props["aria-hidden"] === "true"

  return (
    <span
      data-slot="spinner"
      role={hidden ? undefined : "status"}
      aria-label={hidden ? undefined : (props["aria-label"] ?? "Loading")}
      style={isNumeric ? { width: size, height: size, ...style } : style}
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-muted-foreground",
        !isNumeric && sizeClasses[size],
        className
      )}
      {...props}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="size-full animate-spin motion-reduce:animate-none"
      >
        {SPOKES.map((spoke) => (
          <line
            key={spoke}
            x1="12"
            y1="2.5"
            x2="12"
            y2="6.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity={0.2 + (spoke / SPOKES.length) * 0.8}
            transform={`rotate(${spoke * 45} 12 12)`}
          />
        ))}
      </svg>
    </span>
  )
}

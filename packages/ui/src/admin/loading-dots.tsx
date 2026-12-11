import type { ComponentProps } from "react"
import { cn } from "../cn"

export type LoadingDotsSize = "sm" | "md" | "lg"

const dotSizeClasses: Record<LoadingDotsSize, string> = {
  sm: "size-[3px]",
  md: "size-1",
  lg: "size-1.5",
}

export type LoadingDotsProps = ComponentProps<"span"> & {
  size?: LoadingDotsSize | number
}

export function LoadingDots({ size = "md", children, className, ...props }: LoadingDotsProps) {
  const isNumeric = typeof size === "number"

  return (
    <span
      data-slot="loading-dots"
      aria-live="polite"
      className={cn("inline-flex items-center gap-1.5 text-muted-foreground", className)}
      {...props}
    >
      {children}
      <span aria-hidden="true" className="inline-flex items-center gap-1">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            style={{
              animationDelay: `${index * 200}ms`,
              ...(isNumeric ? { width: size, height: size } : undefined),
            }}
            className={cn(
              "inline-block rounded-full bg-current animate-pulse motion-reduce:animate-none",
              !isNumeric && dotSizeClasses[size]
            )}
          />
        ))}
      </span>
    </span>
  )
}

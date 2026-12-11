import * as React from "react"
import { cn } from "../cn"
import { Skeleton as BaseSkeleton } from "../skeleton"

export type SkeletonProps = Omit<React.ComponentProps<typeof BaseSkeleton>, "shape"> & {
  width?: number | string
  height?: number | string
  boxHeight?: number | string
  show?: boolean
  pill?: boolean
  rounded?: boolean
  squared?: boolean
  shape?: "rounded" | "pill" | "squared"
  button?: boolean
  children?: React.ReactNode
}

export function Skeleton({
  width,
  height,
  boxHeight,
  show,
  pill,
  rounded,
  squared,
  shape,
  button = false,
  animated = true,
  className,
  style,
  children,
  ...props
}: SkeletonProps) {
  const resolvedShape =
    shape ?? (pill ? "pill" : squared ? "squared" : rounded ? "rounded" : "rounded")
  const hasChildren = children !== undefined && children !== null
  const hasFixedSize = width !== undefined || height !== undefined || boxHeight !== undefined
  const isLoading =
    show !== undefined ? show : !hasChildren || !hasFixedSize || button

  const boxStyle: React.CSSProperties = {
    width,
    height: boxHeight ?? height,
    ...style,
  }

  if (!hasChildren) {
    if (!isLoading) return null
    return (
      <BaseSkeleton
        shape={resolvedShape}
        animated={animated}
        style={{
          height: 20,
          ...boxStyle,
        }}
        className={cn(button && "-m-px", className)}
        {...props}
      />
    )
  }

  if (!isLoading) {
    return (
      <div style={hasFixedSize ? boxStyle : style} className={cn("inline-block", className)}>
        {children}
      </div>
    )
  }

  return (
    <div
      style={hasFixedSize ? boxStyle : style}
      className={cn("relative inline-block w-fit", className)}
    >
      <div className="invisible pointer-events-none select-none" aria-hidden="true">
        {children}
      </div>
      <BaseSkeleton
        shape={resolvedShape}
        animated={animated}
        className={cn("absolute inset-0", button && "-inset-px")}
        {...props}
      />
    </div>
  )
}

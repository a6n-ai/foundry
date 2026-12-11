"use client"

import { type ComponentProps, useEffect, useRef, useState } from "react"

import { cn } from "../cn"

export interface VideoProps extends Omit<ComponentProps<"video">, "src" | "width" | "height" | "loop" | "controls"> {
  src: string
  width?: number | string
  height?: number | string
  lazy?: boolean
  loop?: boolean
  controls?: boolean
}

export function Video({
  src,
  width,
  height,
  lazy = true,
  loop = true,
  controls = true,
  autoPlay = false,
  playsInline = true,
  className,
  style,
  ...props
}: VideoProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [shouldLoad, setShouldLoad] = useState(!lazy)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    }
  }, [])

  useEffect(() => {
    if (!lazy) {
      setShouldLoad(true)
      return
    }
    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true)
      return
    }
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true)
          observer.disconnect()
        }
      },
      { rootMargin: "100px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [lazy])

  const numericWidth = typeof width === "number" ? width : Number(width)
  const numericHeight = typeof height === "number" ? height : Number(height)
  const aspectRatio =
    Number.isFinite(numericWidth) && numericWidth > 0 && Number.isFinite(numericHeight) && numericHeight > 0
      ? `${numericWidth} / ${numericHeight}`
      : undefined

  return (
    <div
      ref={containerRef}
      data-slot="video"
      style={{
        width: width ?? undefined,
        maxWidth: "100%",
        aspectRatio,
      }}
      className={cn("min-w-0 overflow-hidden rounded-(--ui-radius-card) border border-border bg-card", className)}
    >
      <video
        src={shouldLoad ? src : undefined}
        width={width}
        height={height}
        controls={controls}
        loop={loop}
        autoPlay={reducedMotion ? false : autoPlay}
        playsInline={playsInline}
        preload={lazy && !shouldLoad ? "none" : props.preload}
        style={style}
        className="block h-auto w-full object-cover"
        {...props}
      />
    </div>
  )
}

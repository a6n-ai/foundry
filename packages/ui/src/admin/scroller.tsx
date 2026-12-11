"use client"

import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon } from "lucide-react"
import { type ComponentProps, type ReactNode, useRef } from "react"

import { Button } from "../button"
import { cn } from "../cn"

export type ScrollerOverflow = "x" | "y" | "both" | "horizontal" | "vertical" | "free"

export interface ScrollerProps extends ComponentProps<"div"> {
  height?: number | string
  width?: number | string
  overflow?: ScrollerOverflow
  withButtons?: boolean
  childrenContainerClassName?: string
  scrollLeftLabel?: string
  scrollRightLabel?: string
  scrollUpLabel?: string
  scrollDownLabel?: string
  children?: ReactNode
}

function normalizeOverflow(overflow: ScrollerOverflow): "x" | "y" | "both" {
  if (overflow === "horizontal") return "x"
  if (overflow === "vertical") return "y"
  if (overflow === "free") return "both"
  return overflow
}

export function Scroller({
  height,
  width,
  overflow = "y",
  withButtons = false,
  childrenContainerClassName,
  scrollLeftLabel = "Scroll items left",
  scrollRightLabel = "Scroll items right",
  scrollUpLabel = "Scroll items up",
  scrollDownLabel = "Scroll items down",
  children,
  className,
  style,
  ...props
}: ScrollerProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const axis = normalizeOverflow(overflow)

  function scrollStep(direction: "prev" | "next", targetAxis: "x" | "y") {
    const viewport = viewportRef.current
    const content = contentRef.current
    if (!viewport || !content) return

    const childrenEls = Array.from(content.children).filter((el): el is HTMLElement => el instanceof HTMLElement)
    const stepDelta = direction === "next" ? 1 : -1

    if (childrenEls.length > 0) {
      if (targetAxis === "x") {
        const current = viewport.scrollLeft
        const target =
          direction === "next"
            ? childrenEls.find((el) => el.offsetLeft > current + 4)
            : [...childrenEls].reverse().find((el) => el.offsetLeft < current - 4)
        if (target) {
          viewport.scrollTo?.({ left: target.offsetLeft, behavior: "smooth" })
          return
        }
      } else {
        const current = viewport.scrollTop
        const target =
          direction === "next"
            ? childrenEls.find((el) => el.offsetTop > current + 4)
            : [...childrenEls].reverse().find((el) => el.offsetTop < current - 4)
        if (target) {
          viewport.scrollTo?.({ top: target.offsetTop, behavior: "smooth" })
          return
        }
      }
    }

    const amount = targetAxis === "x" ? Math.max(viewport.clientWidth * 0.8, 160) : Math.max(viewport.clientHeight * 0.8, 160)
    viewport.scrollBy?.({
      left: targetAxis === "x" ? stepDelta * amount : 0,
      top: targetAxis === "y" ? stepDelta * amount : 0,
      behavior: "smooth",
    })
  }

  const overflowClass =
    axis === "x"
      ? "overflow-x-auto overflow-y-hidden"
      : axis === "y"
        ? "overflow-x-hidden overflow-y-auto"
        : "overflow-auto"

  const layoutClass =
    axis === "x" ? "flex flex-row items-stretch" : axis === "y" ? "flex flex-col items-stretch" : "block"

  return (
    <div data-slot="scroller" style={{ width, height, ...style }} className={cn("relative flex min-w-0 flex-col gap-2", className)} {...props}>
      <div
        ref={viewportRef}
        tabIndex={0}
        className={cn(
          "min-h-0 min-w-0 flex-1 rounded-(--ui-radius-card) outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50",
          "[scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]",
          overflowClass
        )}
      >
        <div ref={contentRef} className={cn(layoutClass, childrenContainerClassName)}>
          {children}
        </div>
      </div>

      {withButtons ? (
        <div className="flex shrink-0 items-center justify-end gap-1.5">
          {axis === "x" || axis === "both" ? (
            <>
              <Button type="button" variant="outline" size="icon" aria-label={scrollLeftLabel} onClick={() => scrollStep("prev", "x")}>
                <ChevronLeftIcon aria-hidden="true" />
              </Button>
              <Button type="button" variant="outline" size="icon" aria-label={scrollRightLabel} onClick={() => scrollStep("next", "x")}>
                <ChevronRightIcon aria-hidden="true" />
              </Button>
            </>
          ) : null}
          {axis === "y" || axis === "both" ? (
            <>
              <Button type="button" variant="outline" size="icon" aria-label={scrollUpLabel} onClick={() => scrollStep("prev", "y")}>
                <ChevronUpIcon aria-hidden="true" />
              </Button>
              <Button type="button" variant="outline" size="icon" aria-label={scrollDownLabel} onClick={() => scrollStep("next", "y")}>
                <ChevronDownIcon aria-hidden="true" />
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

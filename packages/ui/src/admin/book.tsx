import { type ComponentProps, type CSSProperties, type ReactNode, useId } from "react"

import { cn } from "../cn"

export interface ResponsiveWidth {
  sm?: number
  md?: number
  lg?: number
}

export interface BookProps extends Omit<ComponentProps<"div">, "title"> {
  title: ReactNode
  variant?: "simple" | "stripe"
  width?: number | ResponsiveWidth
  color?: string
  textColor?: string
  icon?: ReactNode
  illustration?: ReactNode
  textured?: boolean
}

function getWidthStyle(width: BookProps["width"]): { style: CSSProperties; className: string } {
  if (typeof width === "number") {
    return {
      style: { "--book-w": `${width}px` } as CSSProperties,
      className: "w-(--book-w)",
    }
  }
  if (width && typeof width === "object") {
    const sm = width.sm ?? width.md ?? width.lg ?? 196
    const md = width.md ?? width.sm ?? width.lg ?? 196
    const lg = width.lg ?? width.md ?? width.sm ?? 196
    return {
      style: {
        "--book-w-sm": `${sm}px`,
        "--book-w-md": `${md}px`,
        "--book-w-lg": `${lg}px`,
      } as CSSProperties,
      className: "w-(--book-w-sm) md:w-(--book-w-md) lg:w-(--book-w-lg)",
    }
  }
  return {
    style: { "--book-w": "196px" } as CSSProperties,
    className: "w-(--book-w)",
  }
}

export function Book({
  title,
  variant = "stripe",
  width = 196,
  color,
  textColor,
  icon,
  illustration,
  textured = false,
  className,
  style,
  ...props
}: BookProps) {
  const patternId = useId()
  const widthSpec = getWidthStyle(width)

  const surfaceStyle: CSSProperties = {
    ...widthSpec.style,
    ...(textColor ? { color: textColor } : {}),
    ...(variant === "simple" && color ? { backgroundColor: color } : {}),
    ...style,
  }

  return (
    <div
      data-slot="book"
      data-variant={variant}
      data-textured={textured ? "true" : undefined}
      style={surfaceStyle}
      className={cn(
        "relative flex aspect-[49/60] max-w-full min-w-0 shrink-0 overflow-hidden rounded-r-(--ui-radius-card) rounded-l-xs border border-border bg-card text-card-foreground select-none",
        widthSpec.className,
        className
      )}
      {...props}
    >
      <div aria-hidden="true" className="w-2.5 shrink-0 border-r border-border bg-muted/60" />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {textured ? (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full opacity-10">
            <defs>
              <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="0.75" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
          </svg>
        ) : null}

        {variant === "stripe" ? (
          <>
            <div
              aria-hidden={!icon && !illustration ? "true" : undefined}
              style={color ? { backgroundColor: color } : undefined}
              className="relative flex min-h-14 flex-1 items-center justify-center overflow-hidden border-b border-border bg-muted/40 p-3"
            >
              {illustration ? (
                <span aria-hidden="true" className="flex max-h-full max-w-full items-center justify-center">
                  {illustration}
                </span>
              ) : null}
              {icon ? (
                <span aria-hidden="true" className="flex shrink-0 items-center justify-center [&_svg]:size-6">
                  {icon}
                </span>
              ) : null}
            </div>
            <div className="relative flex min-w-0 flex-col justify-end p-3">
              <div className="min-w-0 text-sm leading-snug font-semibold wrap-break-word">{title}</div>
            </div>
          </>
        ) : (
          <div className="relative flex min-w-0 flex-1 flex-col justify-between p-3">
            <div className="min-w-0 text-sm leading-snug font-semibold wrap-break-word">{title}</div>
            {illustration || icon ? (
              <div aria-hidden="true" className="mt-auto flex items-center justify-start pt-2">
                {illustration ?? <span className="[&_svg]:size-5">{icon}</span>}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}

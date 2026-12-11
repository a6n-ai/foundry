import { PlusIcon } from "lucide-react"
import { type ComponentProps, createContext, type CSSProperties, type ReactNode, useContext } from "react"

import { cn } from "../cn"

export interface ResponsiveGridCount {
  sm?: number
  md?: number
  lg?: number
}

export interface ResponsiveGridPlacement {
  sm?: number | string
  md?: number | string
  lg?: number | string
}

interface GridSystemContextValue {
  guideWidth: number
  dashedGuides: boolean
  debug: boolean
}

const GridSystemContext = createContext<GridSystemContextValue>({
  guideWidth: 1,
  dashedGuides: false,
  debug: false,
})

const GridCountsContext = createContext<{ sm: number; md: number; lg: number; rowsSm: number; rowsMd: number; rowsLg: number }>({
  sm: 1,
  md: 1,
  lg: 1,
  rowsSm: 1,
  rowsMd: 1,
  rowsLg: 1,
})

function resolveCounts(value: number | ResponsiveGridCount) {
  if (typeof value === "number") {
    return { sm: value, md: value, lg: value }
  }
  const sm = value.sm ?? 1
  const md = value.md ?? sm
  const lg = value.lg ?? md
  return { sm, md, lg }
}

function resolvePlacement(value?: number | string | ResponsiveGridPlacement) {
  if (value === undefined) return { sm: "auto", md: "auto", lg: "auto" }
  if (typeof value === "number" || typeof value === "string") {
    const v = String(value)
    return { sm: v, md: v, lg: v }
  }
  const sm = value.sm !== undefined ? String(value.sm) : "auto"
  const md = value.md !== undefined ? String(value.md) : sm
  const lg = value.lg !== undefined ? String(value.lg) : md
  return { sm, md, lg }
}

export function GridPage({ children, className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="grid-page" className={cn("mx-auto w-full max-w-5xl min-w-0 px-4", className)} {...props}>
      {children}
    </div>
  )
}

export interface GridSystemProps extends ComponentProps<"div"> {
  guideWidth?: number
  dashedGuides?: boolean
  debug?: boolean
  unstable_useContainer?: boolean
}

export function GridSystem({
  guideWidth = 1,
  dashedGuides = false,
  debug = false,
  unstable_useContainer,
  children,
  className,
  ...props
}: GridSystemProps) {
  return (
    <GridSystemContext.Provider value={{ guideWidth, dashedGuides, debug }}>
      <div
        data-slot="grid-system"
        data-debug={debug ? "true" : undefined}
        data-container={unstable_useContainer ? "true" : undefined}
        className={cn("w-full min-w-0", unstable_useContainer && "@container", className)}
        {...props}
      >
        {children}
      </div>
    </GridSystemContext.Provider>
  )
}

export interface GridProps extends ComponentProps<"div"> {
  columns: number | ResponsiveGridCount
  rows: number | ResponsiveGridCount
  height?: "preserve-aspect-ratio" | number | string
  hideGuides?: "row" | "column" | "both" | "none"
}

export function Grid({
  columns,
  rows,
  height,
  hideGuides = "none",
  children,
  className,
  style,
  ...props
}: GridProps) {
  const { guideWidth, dashedGuides, debug } = useContext(GridSystemContext)
  const cols = resolveCounts(columns)
  const rws = resolveCounts(rows)

  const gridStyle = {
    "--grid-cols-sm": cols.sm,
    "--grid-cols-md": cols.md,
    "--grid-cols-lg": cols.lg,
    "--grid-rows-sm": rws.sm,
    "--grid-rows-md": rws.md,
    "--grid-rows-lg": rws.lg,
    ...(height === "preserve-aspect-ratio"
      ? { aspectRatio: `${cols.lg} / ${rws.lg}` }
      : height !== undefined
        ? { height }
        : {}),
    ...style,
  } as CSSProperties & Record<`--${string}`, number>

  const guideCount = Math.max(cols.sm * rws.sm, cols.md * rws.md, cols.lg * rws.lg)
  const showRowGuides = hideGuides !== "row" && hideGuides !== "both"
  const showColGuides = hideGuides !== "column" && hideGuides !== "both"
  const guideClass = cn(
    "border-border",
    dashedGuides ? "border-dashed" : "border-solid",
    debug && "bg-muted/20"
  )

  return (
    <GridCountsContext.Provider value={{ sm: cols.sm, md: cols.md, lg: cols.lg, rowsSm: rws.sm, rowsMd: rws.md, rowsLg: rws.lg }}>
      <div
        data-slot="grid"
        data-hide-guides={hideGuides}
        style={gridStyle}
        className={cn(
          "relative grid w-full min-w-0",
          "grid-cols-[repeat(var(--grid-cols-sm),minmax(0,1fr))] md:grid-cols-[repeat(var(--grid-cols-md),minmax(0,1fr))] lg:grid-cols-[repeat(var(--grid-cols-lg),minmax(0,1fr))]",
          "grid-rows-[repeat(var(--grid-rows-sm),minmax(0,1fr))] md:grid-rows-[repeat(var(--grid-rows-md),minmax(0,1fr))] lg:grid-rows-[repeat(var(--grid-rows-lg),minmax(0,1fr))]",
          className
        )}
        {...props}
      >
        {hideGuides !== "both" && guideWidth > 0 ? (
          <div
            aria-hidden="true"
            style={{
              borderTopWidth: showRowGuides ? guideWidth : 0,
              borderLeftWidth: showColGuides ? guideWidth : 0,
            }}
            className={cn(
              "pointer-events-none absolute inset-0 z-0 grid overflow-hidden",
              guideClass,
              "grid-cols-[repeat(var(--grid-cols-sm),minmax(0,1fr))] md:grid-cols-[repeat(var(--grid-cols-md),minmax(0,1fr))] lg:grid-cols-[repeat(var(--grid-cols-lg),minmax(0,1fr))]",
              "grid-rows-[repeat(var(--grid-rows-sm),minmax(0,1fr))] md:grid-rows-[repeat(var(--grid-rows-md),minmax(0,1fr))] lg:grid-rows-[repeat(var(--grid-rows-lg),minmax(0,1fr))]"
            )}
          >
            {Array.from({ length: guideCount }, (_, idx) => (
              <div
                key={idx}
                style={{
                  borderRightWidth: showColGuides ? guideWidth : 0,
                  borderBottomWidth: showRowGuides ? guideWidth : 0,
                }}
                className={guideClass}
              />
            ))}
          </div>
        ) : null}
        {children}
      </div>
    </GridCountsContext.Provider>
  )
}

export interface GridCellProps extends ComponentProps<"div"> {
  column?: number | string | ResponsiveGridPlacement
  row?: number | string | ResponsiveGridPlacement
  solid?: boolean
}

export function GridCell({ column, row, solid = false, children, className, style, ...props }: GridCellProps) {
  const col = resolvePlacement(column)
  const rw = resolvePlacement(row)

  const cellStyle: CSSProperties = {
    "--cell-col-sm": col.sm,
    "--cell-col-md": col.md,
    "--cell-col-lg": col.lg,
    "--cell-row-sm": rw.sm,
    "--cell-row-md": rw.md,
    "--cell-row-lg": rw.lg,
    ...style,
  } as CSSProperties

  return (
    <div
      data-slot="grid-cell"
      data-solid={solid ? "true" : undefined}
      style={cellStyle}
      className={cn(
        "relative z-10 min-w-0 p-4",
        "[grid-column:var(--cell-col-sm)] md:[grid-column:var(--cell-col-md)] lg:[grid-column:var(--cell-col-lg)]",
        "[grid-row:var(--cell-row-sm)] md:[grid-row:var(--cell-row-md)] lg:[grid-row:var(--cell-row-lg)]",
        solid && "bg-card",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export interface GridCrossProps extends ComponentProps<"span"> {
  column: number | ResponsiveGridCount
  row: number | ResponsiveGridCount
}

export function GridCross({ column, row, className, style, ...props }: GridCrossProps) {
  const counts = useContext(GridCountsContext)
  const col = resolveCounts(column)
  const rw = resolveCounts(row)

  const crossStyle: CSSProperties = {
    "--cross-left-sm": `${((col.sm - 1) / Math.max(1, counts.sm)) * 100}%`,
    "--cross-left-md": `${((col.md - 1) / Math.max(1, counts.md)) * 100}%`,
    "--cross-left-lg": `${((col.lg - 1) / Math.max(1, counts.lg)) * 100}%`,
    "--cross-top-sm": `${((rw.sm - 1) / Math.max(1, counts.rowsSm)) * 100}%`,
    "--cross-top-md": `${((rw.md - 1) / Math.max(1, counts.rowsMd)) * 100}%`,
    "--cross-top-lg": `${((rw.lg - 1) / Math.max(1, counts.rowsLg)) * 100}%`,
    ...style,
  } as CSSProperties

  return (
    <span
      data-slot="grid-cross"
      aria-hidden="true"
      style={crossStyle}
      className={cn(
        "pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 text-muted-foreground",
        "left-(--cross-left-sm) md:left-(--cross-left-md) lg:left-(--cross-left-lg)",
        "top-(--cross-top-sm) md:top-(--cross-top-md) lg:top-(--cross-top-lg)",
        className
      )}
      {...props}
    >
      <PlusIcon className="size-3.5" />
    </span>
  )
}

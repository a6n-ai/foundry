import type { ReactElement } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "../button"
import { cn } from "../cn"

export type PaginationLink = {
  title: string
  href?: string
  onClick?: () => void
  render?: ReactElement
}

export type PaginationProps = {
  previous?: PaginationLink
  next?: PaginationLink
  className?: string
}

function PaginationItem({
  direction,
  item,
}: {
  direction: "previous" | "next"
  item: PaginationLink
}) {
  const isPrev = direction === "previous"
  const label = isPrev ? "Previous" : "Next"
  const ariaLabel = `Go to ${direction} page: ${item.title}`
  const linkRender = item.render ?? (item.href ? <a href={item.href} /> : undefined)

  return (
    <Button
      type={linkRender ? undefined : "button"}
      variant="outline"
      aria-label={ariaLabel}
      render={linkRender}
      onClick={item.onClick}
      className={cn(
        "h-auto max-w-[48%] min-w-0 py-2",
        isPrev ? "justify-start text-left" : "ml-auto justify-end text-right"
      )}
    >
      {isPrev ? <ChevronLeftIcon aria-hidden="true" className="shrink-0" /> : null}
      <span className="flex min-w-0 flex-col">
        <span className="text-xs font-normal text-muted-foreground">{label}</span>
        <span className="truncate font-medium text-foreground">{item.title}</span>
      </span>
      {!isPrev ? <ChevronRightIcon aria-hidden="true" className="shrink-0" /> : null}
    </Button>
  )
}

export function Pagination({ previous, next, className }: PaginationProps) {
  if (!previous && !next) return null

  return (
    <nav
      data-slot="pagination"
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-4", className)}
    >
      {previous ? <PaginationItem direction="previous" item={previous} /> : <span />}
      {next ? <PaginationItem direction="next" item={next} /> : null}
    </nav>
  )
}

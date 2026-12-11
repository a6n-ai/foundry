import type { ComponentProps } from "react"
import { Button } from "../button"
import { cn } from "../cn"
import { Spinner } from "./spinner"

export type LoadMoreButtonProps = ComponentProps<typeof Button> & {
  loading?: boolean
  noGap?: boolean
  noBorderRadius?: boolean
}

export function LoadMoreButton({
  loading = false,
  noGap = false,
  noBorderRadius = false,
  disabled,
  variant = "outline",
  className,
  children = "Load More",
  ...props
}: LoadMoreButtonProps) {
  return (
    <Button
      type="button"
      data-slot="load-more-button"
      variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "w-full",
        !noGap && "mt-4",
        noBorderRadius && "rounded-none",
        className
      )}
      {...props}
    >
      {loading ? <Spinner size="sm" aria-hidden="true" /> : null}
      <span className="truncate">{children}</span>
    </Button>
  )
}

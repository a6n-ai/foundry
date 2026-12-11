import type { ComponentProps } from "react"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { Button } from "../button"
import { cn } from "../cn"
import { Separator } from "../separator"

export type ShowMoreProps = ComponentProps<typeof Button> & {
  expanded?: boolean
  noBorder?: boolean
  showMoreLabel?: string
  showLessLabel?: string
}

export function ShowMore({
  expanded = false,
  noBorder = false,
  showMoreLabel = "Show More",
  showLessLabel = "Show Less",
  variant = "outline",
  className,
  children,
  ...props
}: ShowMoreProps) {
  return (
    <div data-slot="show-more" className="flex w-full items-center gap-3">
      {!noBorder ? <Separator className="flex-1" /> : null}
      <Button
        type="button"
        variant={variant}
        aria-expanded={expanded}
        className={cn("shrink-0 rounded-(--ui-radius-badge)", className)}
        {...props}
      >
        <span>{children ?? (expanded ? showLessLabel : showMoreLabel)}</span>
        {expanded ? (
          <ChevronUpIcon aria-hidden="true" />
        ) : (
          <ChevronDownIcon aria-hidden="true" />
        )}
      </Button>
      {!noBorder ? <Separator className="flex-1" /> : null}
    </div>
  )
}

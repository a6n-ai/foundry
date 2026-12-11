import { LockIcon } from "lucide-react"
import type { ComponentProps } from "react"

import { cn } from "../cn"

export interface PhoneProps extends ComponentProps<"div"> {
  address?: string
  variant?: "light" | "dark"
}

export function Phone({ address, variant, children, className, ...props }: PhoneProps) {
  return (
    <div
      data-slot="phone"
      data-variant={variant}
      className={cn(
        "min-w-0 rounded-[2rem] border border-border bg-card p-2 text-card-foreground",
        variant === "dark" && "dark bg-background text-foreground",
        className
      )}
      {...props}
    >
      <div className="relative flex aspect-[9/19.5] w-full min-w-0 flex-col overflow-hidden rounded-[1.5rem] border border-border bg-background">
        <div aria-hidden="true" className="flex shrink-0 flex-col items-center gap-1.5 border-b border-border bg-muted/30 px-3 pt-2 pb-1.5">
          <span className="h-2.5 w-16 rounded-full bg-border" />
          {address ? (
            <div className="flex w-full min-w-0 items-center justify-center gap-1 rounded-(--ui-radius-control) border border-border bg-muted/50 px-2 py-0.5 font-mono text-caption-2 text-muted-foreground">
              <LockIcon className="size-2.5 shrink-0" />
              <span className="min-w-0 truncate">{address}</span>
            </div>
          ) : null}
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{children}</div>
        <div aria-hidden="true" className="flex shrink-0 justify-center py-1.5">
          <span className="h-1 w-16 rounded-full bg-border" />
        </div>
      </div>
    </div>
  )
}

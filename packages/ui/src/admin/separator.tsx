"use client"

import * as React from "react"
import { cn } from "../cn"
import { Separator as BaseSeparator } from "../separator"

export type SeparatorProps = React.ComponentProps<typeof BaseSeparator> & {
  inset?: boolean
}

export function Separator({
  inset = false,
  className,
  ...props
}: SeparatorProps) {
  return (
    <BaseSeparator
      data-inset={inset || undefined}
      className={cn(
        inset &&
          "data-[orientation=horizontal]:mx-px data-[orientation=horizontal]:w-[calc(100%-2px)] data-[orientation=vertical]:my-px data-[orientation=vertical]:h-[calc(100%-2px)]",
        className
      )}
      {...props}
    />
  )
}

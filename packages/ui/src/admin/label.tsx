"use client"

import * as React from "react"
import { cn } from "../cn"
import { Label as BaseLabel } from "../label"

export type LabelProps = Omit<React.ComponentProps<typeof BaseLabel>, "children"> & {
  value?: React.ReactNode
  withInput?: boolean
  bypassCasing?: boolean
  children?: React.ReactNode
}

export function Label({
  value,
  withInput = false,
  bypassCasing = false,
  className,
  children,
  ...props
}: LabelProps) {
  const labelText = value ?? children

  if (value !== undefined && children !== undefined) {
    return (
      <div className="grid gap-1.5">
        <BaseLabel
          data-with-input={withInput || undefined}
          data-bypass-casing={bypassCasing || undefined}
          className={cn(
            "min-w-0 text-xs font-medium text-muted-foreground",
            withInput && "mb-0.5",
            className
          )}
          {...props}
        >
          <span className="min-w-0 truncate">{value}</span>
        </BaseLabel>
        {children}
      </div>
    )
  }

  return (
    <BaseLabel
      data-with-input={withInput || undefined}
      data-bypass-casing={bypassCasing || undefined}
      className={cn(
        "min-w-0 text-xs font-medium text-muted-foreground",
        withInput && "mb-1.5",
        className
      )}
      {...props}
    >
      <span className="min-w-0 truncate">{labelText}</span>
    </BaseLabel>
  )
}

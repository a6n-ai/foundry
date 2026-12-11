"use client"

import type { ComponentProps } from "react"

import { cn } from "../cn"

export function MiddleTruncate({ value, tail = 6, className, onCopy, ...props }: ComponentProps<"span"> & { value: string; tail?: number }) {
  const chars = Array.from(value)
  const split = tail > 0 && chars.length > tail
  return (
    <span
      data-slot="middle-truncate"
      title={value}
      className={cn("flex max-w-full min-w-0 whitespace-pre", className)}
      // Two flex items would copy with a line break between them.
      onCopy={(event) => {
        event.clipboardData.setData("text/plain", value)
        event.preventDefault()
        onCopy?.(event)
      }}
      {...props}
    >
      <span className="truncate">{split ? chars.slice(0, -tail).join("") : value}</span>
      {split ? <span className="shrink-0">{chars.slice(-tail).join("")}</span> : null}
    </span>
  )
}

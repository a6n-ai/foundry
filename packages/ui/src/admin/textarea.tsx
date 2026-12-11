"use client"

import * as React from "react"
import { cn } from "../cn"
import { Textarea as BaseTextarea } from "../textarea"
import { Label } from "./label"

export type TextareaSize = "small" | "medium" | "large"

const SIZE_CLASSES: Record<TextareaSize, string> = {
  small: "px-2 py-1.5 text-xs",
  medium: "px-2.5 py-2 text-sm",
  large: "px-3 py-2.5 text-base",
}

export type TextareaProps = React.ComponentProps<typeof BaseTextarea> & {
  size?: TextareaSize
  error?: string | boolean
  label?: React.ReactNode
}

export function Textarea({
  id,
  size = "medium",
  error,
  label,
  className,
  ...props
}: TextareaProps) {
  const generatedId = React.useId()
  const textareaId = id ?? generatedId
  const errorId = typeof error === "string" && error ? `${textareaId}-error` : undefined
  const isInvalid = Boolean(error) || props["aria-invalid"] === true || props["aria-invalid"] === "true"
  const describedBy = [props["aria-describedby"], errorId].filter(Boolean).join(" ") || undefined

  const control = (
    <BaseTextarea
      id={textareaId}
      aria-invalid={isInvalid || undefined}
      aria-describedby={describedBy}
      className={cn("min-w-0 transition-none", SIZE_CLASSES[size], className)}
      {...props}
    />
  )

  if (!label && !errorId) return control

  return (
    <div className="grid min-w-0 gap-1.5">
      {label ? <Label htmlFor={textareaId} value={label} withInput /> : null}
      {control}
      {errorId ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

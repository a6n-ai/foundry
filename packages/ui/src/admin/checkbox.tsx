"use client"

import * as React from "react"
import { CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { CheckIcon, MinusIcon } from "lucide-react"
import { Checkbox as BaseCheckbox } from "../checkbox"
import { cn } from "../cn"

export type CheckboxProps = Omit<React.ComponentProps<typeof BaseCheckbox>, "onChange" | "children"> & {
  children?: React.ReactNode
  indeterminate?: boolean
  onChange?: (checked: boolean) => void
}

export function Checkbox({
  id,
  checked,
  indeterminate = false,
  disabled,
  onChange,
  onCheckedChange,
  children,
  className,
  ...props
}: CheckboxProps) {
  const generatedId = React.useId()
  const checkboxId = id ?? generatedId
  const resolvedChecked = indeterminate ? "indeterminate" : checked

  const control = (
    <BaseCheckbox
      id={checkboxId}
      checked={resolvedChecked}
      disabled={disabled}
      onCheckedChange={(next, details) => {
        onCheckedChange?.(next, details)
        onChange?.(next === true)
      }}
      className={cn("transition-none", !children && className)}
      {...props}
    >
      <CheckboxIndicator className="grid place-content-center text-current">
        {indeterminate || checked === "indeterminate" ? (
          <MinusIcon className="size-3.5" aria-hidden="true" />
        ) : (
          <CheckIcon className="size-3.5" aria-hidden="true" />
        )}
      </CheckboxIndicator>
    </BaseCheckbox>
  )

  if (!children) return control

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      {control}
      <label
        htmlFor={checkboxId}
        className={cn(
          "min-w-0 cursor-pointer truncate text-sm text-foreground select-none",
          disabled && "cursor-not-allowed opacity-50"
        )}
      >
        {children}
      </label>
    </span>
  )
}

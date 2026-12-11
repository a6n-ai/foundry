"use client"

import * as React from "react"
import { TriangleAlertIcon } from "lucide-react"
import { cn } from "../cn"
import { Switch as BaseSwitch, SwitchThumb } from "../switch"

export type ToggleSize = "small" | "medium" | "large" | "sm" | "default"
export type ToggleColor = "default" | "amber" | "red"

const COLOR_CLASSES: Record<ToggleColor, string> = {
  default: "data-checked:bg-primary",
  // No warning token yet: amber is told apart by the thumb icon.
  amber: "data-checked:bg-foreground",
  red: "data-checked:bg-destructive",
}

export type ToggleProps = Omit<React.ComponentProps<typeof BaseSwitch>, "size" | "onChange" | "children"> & {
  children?: React.ReactNode
  size?: ToggleSize
  color?: ToggleColor
  icon?: {
    checked?: React.ReactNode
    unchecked?: React.ReactNode
  }
  direction?: "label-first" | "switch-first"
  labelCasing?: "title" | "normal"
  onChange?: (checked: boolean) => void
}

export function Toggle({
  id,
  size = "medium",
  color = "default",
  icon,
  direction = "label-first",
  labelCasing = "title",
  checked,
  defaultChecked,
  disabled,
  onChange,
  onCheckedChange,
  children,
  className,
  ...props
}: ToggleProps) {
  const generatedId = React.useId()
  const switchId = id ?? generatedId
  const [innerChecked, setInnerChecked] = React.useState(Boolean(defaultChecked))
  const isChecked = checked !== undefined ? checked : innerChecked

  const baseSize = size === "small" || size === "sm" ? "sm" : "default"
  const isLarge = size === "large"

  const switchEl = (
    <BaseSwitch
      id={switchId}
      size={baseSize}
      checked={checked}
      defaultChecked={checked === undefined ? defaultChecked : undefined}
      disabled={disabled}
      onCheckedChange={(next, details) => {
        if (checked === undefined) setInnerChecked(next)
        onCheckedChange?.(next, details)
        onChange?.(next)
      }}
      className={cn(
        "transition-none",
        COLOR_CLASSES[color],
        isLarge && "h-6 w-11",
        !children && className
      )}
      {...props}
    >
      <SwitchThumb
        className={cn(
          "flex items-center justify-center transition-none [&>svg]:size-2.5",
          isLarge && "size-5 data-checked:translate-x-5"
        )}
      >
        {icon ? (isChecked ? icon.checked : icon.unchecked) : color === "amber" ? <TriangleAlertIcon aria-hidden="true" /> : null}
      </SwitchThumb>
    </BaseSwitch>
  )

  if (!children) return switchEl

  const labelEl = (
    <label
      htmlFor={switchId}
      className={cn(
        "min-w-0 cursor-pointer truncate text-sm text-foreground select-none",
        labelCasing === "title" && "font-medium",
        disabled && "cursor-not-allowed opacity-50"
      )}
    >
      {children}
    </label>
  )

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
      {direction === "switch-first" ? (
        <>
          {switchEl}
          {labelEl}
        </>
      ) : (
        <>
          {labelEl}
          {switchEl}
        </>
      )}
    </span>
  )
}

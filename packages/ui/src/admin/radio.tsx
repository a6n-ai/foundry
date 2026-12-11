"use client"

import * as React from "react"
import { cn } from "../cn"
import { RadioGroup as BaseRadioGroup, RadioGroupItem as BaseRadioGroupItem } from "../radio-group"

export type RadioGroupProps = Omit<React.ComponentProps<typeof BaseRadioGroup>, "onChange"> & {
  label?: React.ReactNode
  onChange?: (value: string) => void
}

export function RadioGroup({
  label,
  onChange,
  onValueChange,
  className,
  children,
  ...props
}: RadioGroupProps) {
  const legendId = React.useId()

  const group = (
    <BaseRadioGroup
      aria-labelledby={label && !props["aria-label"] && !props["aria-labelledby"] ? legendId : props["aria-labelledby"]}
      onValueChange={(next, details) => {
        onValueChange?.(next, details)
        onChange?.(next)
      }}
      className={cn("min-w-0", className)}
      {...props}
    >
      {children}
    </BaseRadioGroup>
  )

  if (!label) return group

  return (
    <fieldset className="grid min-w-0 gap-2 border-0 p-0">
      <legend id={legendId} className="mb-1 text-sm font-medium text-foreground">
        {label}
      </legend>
      {group}
    </fieldset>
  )
}

export type RadioGroupItemProps = Omit<React.ComponentProps<typeof BaseRadioGroupItem>, "children"> & {
  children?: React.ReactNode
}

export function RadioGroupItem({
  id,
  disabled,
  className,
  children,
  ...props
}: RadioGroupItemProps) {
  const generatedId = React.useId()
  const itemId = id ?? generatedId

  const radio = (
    <BaseRadioGroupItem
      id={itemId}
      disabled={disabled}
      className={cn("transition-none", !children && className)}
      {...props}
    />
  )

  if (!children) return radio

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      {radio}
      <label
        htmlFor={itemId}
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

export type RadioProps = Omit<React.ComponentProps<"input">, "type">

export function Radio({ className, ...props }: RadioProps) {
  return (
    <input
      type="radio"
      className={cn(
        "size-4 shrink-0 cursor-pointer accent-primary outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export function useRadio(props: { value: string; disabled?: boolean }) {
  return {
    component: <BaseRadioGroupItem value={props.value} disabled={props.disabled} className="transition-none" />,
  }
}

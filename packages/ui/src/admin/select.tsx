"use client"

import * as React from "react"
import { cn } from "../cn"
import {
  Select as BaseSelect,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "../select"
import { Label } from "./label"

export type SelectSize = "small" | "medium" | "large" | "sm" | "default"

export type SelectProps = Omit<React.ComponentProps<typeof BaseSelect>, "children" | "onChange"> & {
  size?: SelectSize
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  error?: string | boolean
  label?: React.ReactNode
  placeholder?: string
  className?: string
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  onChange?: (value: string) => void
  children?: React.ReactNode
}

function isComposableChildren(children: React.ReactNode): boolean {
  return React.Children.toArray(children).some(
    (child) =>
      React.isValidElement(child) &&
      (child.type === SelectTrigger || child.type === SelectContent)
  )
}

function optionValue(props: { value?: string | number | readonly string[]; children?: React.ReactNode }): string {
  if (props.value !== undefined) return String(props.value)
  if (typeof props.children === "string" || typeof props.children === "number") return String(props.children)
  return ""
}

function renderParsedOptions(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, (child, index) => {
    if (!React.isValidElement(child)) return null
    if (child.type === "option") {
      const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement>
      const val = optionValue(props)
      return (
        <SelectItem key={child.key ?? `${val}-${index}`} value={val} disabled={props.disabled}>
          {props.children}
        </SelectItem>
      )
    }
    if (child.type === "optgroup") {
      const props = child.props as React.OptgroupHTMLAttributes<HTMLOptGroupElement>
      return (
        <SelectGroup key={child.key ?? `group-${index}`}>
          {props.label ? <SelectGroupLabel>{props.label}</SelectGroupLabel> : null}
          {renderParsedOptions(props.children)}
        </SelectGroup>
      )
    }
    return child
  })
}

export function Select({
  id,
  size = "medium",
  prefix,
  suffix,
  error,
  label,
  placeholder,
  className,
  children,
  onChange,
  onValueChange,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: SelectProps) {
  const generatedId = React.useId()
  const selectId = id ?? generatedId
  const labelId = `${selectId}-label`
  const errorId = typeof error === "string" && error ? `${selectId}-error` : undefined
  const isInvalid = Boolean(error)

  const handleValueChange: React.ComponentProps<typeof BaseSelect>["onValueChange"] = (next, details) => {
    onValueChange?.(next, details)
    onChange?.(next)
  }

  if (isComposableChildren(children)) {
    return (
      <BaseSelect onValueChange={handleValueChange} {...props}>
        {children}
      </BaseSelect>
    )
  }

  const triggerSize = size === "small" || size === "sm" ? "sm" : "default"
  const largeClass = size === "large" ? "h-9 pointer-coarse:h-11 text-base" : undefined

  const control = (
    <BaseSelect onValueChange={handleValueChange} {...props}>
      <SelectTrigger
        id={selectId}
        size={triggerSize}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy ?? (label ? labelId : undefined)}
        aria-invalid={isInvalid || undefined}
        aria-describedby={errorId}
        className={cn(
          "min-w-0 transition-none",
          largeClass,
          isInvalid && "border-destructive focus-visible:border-destructive focus-visible:ring-destructive",
          className
        )}
      >
        {prefix ? (
          <span className="inline-flex shrink-0 items-center text-muted-foreground" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        <SelectValue placeholder={placeholder} />
        {suffix ? (
          <span className="inline-flex shrink-0 items-center text-muted-foreground" aria-hidden="true">
            {suffix}
          </span>
        ) : null}
      </SelectTrigger>
      <SelectContent>{renderParsedOptions(children)}</SelectContent>
    </BaseSelect>
  )

  if (!label && !errorId) return control

  return (
    <div className="grid min-w-0 gap-1.5">
      {label ? (
        <Label id={labelId} htmlFor={selectId} value={label} withInput />
      ) : null}
      {control}
      {errorId ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export {
  SelectTrigger,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectValue,
}

"use client"

import * as React from "react"
import { SearchIcon } from "lucide-react"
import { cn } from "../cn"
import { Input as BaseInput } from "../input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "../input-group"
import { Kbd } from "./keyboard-input"
import { Label } from "./label"

export type InputSize = "small" | "medium" | "large"

const SIZE_CLASSES: Record<InputSize, string> = {
  small: "h-7 text-xs pointer-coarse:h-10 pointer-coarse:text-base",
  medium: "h-8 text-sm pointer-coarse:h-11 pointer-coarse:text-base",
  large: "h-9 text-base pointer-coarse:h-11",
}

export type InputProps = Omit<React.ComponentProps<"input">, "size" | "prefix"> & {
  size?: InputSize
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  prefixStyling?: boolean
  suffixStyling?: boolean
  prefixContainer?: boolean
  suffixContainer?: boolean
  rounded?: boolean
  error?: string | boolean
  label?: React.ReactNode
  wrapperClassName?: string
}

export function Input({
  id,
  size = "medium",
  prefix,
  suffix,
  prefixStyling = true,
  suffixStyling = true,
  prefixContainer = true,
  suffixContainer = true,
  rounded = false,
  error,
  label,
  className,
  wrapperClassName,
  ...props
}: InputProps) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId
  const errorId = typeof error === "string" && error ? `${inputId}-error` : undefined
  const isInvalid = Boolean(error) || props["aria-invalid"] === true || props["aria-invalid"] === "true"
  const describedBy = [props["aria-describedby"], errorId].filter(Boolean).join(" ") || undefined

  const hasAddons = prefix !== undefined || suffix !== undefined

  const field = hasAddons ? (
    <InputGroup
      className={cn(
        "rounded-(--ui-radius-control) transition-none",
        SIZE_CLASSES[size],
        rounded && "rounded-full",
        isInvalid && "border-destructive has-[[data-slot=input-group-control]:focus-visible]:border-destructive has-[[data-slot=input-group-control]:focus-visible]:ring-destructive",
        wrapperClassName
      )}
    >
      {prefix !== undefined ? (
        prefixContainer ? (
          <InputGroupAddon
            align="inline-start"
            className={cn(
              "h-full py-0 text-xs",
              prefixStyling ? "border-r border-(--control-border,var(--input)) bg-muted/50 px-2.5" : "px-2"
            )}
          >
            {prefix}
          </InputGroupAddon>
        ) : (
          <span className="order-first pl-2 text-muted-foreground">{prefix}</span>
        )
      ) : null}
      <InputGroupInput
        id={inputId}
        aria-invalid={isInvalid || undefined}
        aria-describedby={describedBy}
        className={cn("h-full min-w-0", rounded && "rounded-full", className)}
        {...props}
      />
      {suffix !== undefined ? (
        suffixContainer ? (
          <InputGroupAddon
            align="inline-end"
            className={cn(
              "h-full py-0 text-xs",
              suffixStyling ? "border-l border-(--control-border,var(--input)) bg-muted/50 px-2.5" : "px-2"
            )}
          >
            {suffix}
          </InputGroupAddon>
        ) : (
          <span className="order-last pr-2 text-muted-foreground">{suffix}</span>
        )
      ) : null}
    </InputGroup>
  ) : (
    <BaseInput
      id={inputId}
      aria-invalid={isInvalid || undefined}
      aria-describedby={describedBy}
      className={cn(
        "transition-none",
        SIZE_CLASSES[size],
        rounded && "rounded-full",
        className
      )}
      {...props}
    />
  )

  if (!label && !errorId) return field

  return (
    <div className={cn("grid min-w-0 gap-1.5", wrapperClassName)}>
      {label ? (
        <Label htmlFor={inputId} value={label} withInput />
      ) : null}
      {field}
      {errorId ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export type SearchInputProps = Omit<InputProps, "prefix" | "suffix" | "type"> & {
  cmdk?: boolean
  onClear?: () => void
}

export function SearchInput({
  cmdk = false,
  value,
  defaultValue,
  onChange,
  onClear,
  onKeyDown,
  placeholder = "Search...",
  size = "medium",
  className,
  ref,
  ...props
}: SearchInputProps) {
  const innerRef = React.useRef<HTMLInputElement>(null)
  const [uncontrolledValue, setUncontrolledValue] = React.useState(
    typeof defaultValue === "string" ? defaultValue : ""
  )
  const isControlled = value !== undefined
  const currentValue = isControlled ? String(value) : uncontrolledValue
  const isDirty = currentValue.length > 0

  function setRefs(node: HTMLInputElement | null) {
    innerRef.current = node
    if (typeof ref === "function") ref(node)
    else if (ref && "current" in ref) {
      ;(ref as React.MutableRefObject<HTMLInputElement | null>).current = node
    }
  }

  function clearValue() {
    if (!isControlled) setUncontrolledValue("")
    if (innerRef.current && onChange) {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
      setter?.call(innerRef.current, "")
      innerRef.current.dispatchEvent(new Event("input", { bubbles: true }))
      onChange({
        target: innerRef.current,
        currentTarget: innerRef.current,
      } as React.ChangeEvent<HTMLInputElement>)
    }
    onClear?.()
  }

  return (
    <Input
      ref={setRefs}
      type="search"
      size={size}
      value={isControlled ? value : uncontrolledValue}
      placeholder={placeholder}
      aria-label={props["aria-label"] ?? placeholder}
      prefix={<SearchIcon className="size-3.5 text-muted-foreground" />}
      prefixStyling={false}
      suffix={
        cmdk ? (
          isDirty ? (
            <Kbd small>Esc</Kbd>
          ) : (
            <span className="inline-flex items-center gap-0.5">
              <Kbd small meta />
              <Kbd small>K</Kbd>
            </span>
          )
        ) : undefined
      }
      suffixStyling={false}
      onChange={(event) => {
        if (!isControlled) setUncontrolledValue(event.target.value)
        onChange?.(event)
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isDirty) {
          event.preventDefault()
          clearValue()
        }
        onKeyDown?.(event)
      }}
      className={className}
      {...props}
    />
  )
}

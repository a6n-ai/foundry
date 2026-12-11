"use client"

import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { XIcon } from "lucide-react"
import { cn } from "../cn"
import type { Input } from "../input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "../input-group"
import { Kbd } from "../kbd"
import { Label } from "../label"

export type ClearableInputProps = Omit<ComponentProps<typeof Input>, "prefix"> & {
  label?: ReactNode
  cmdk?: boolean
  onClear?: () => void
  prefix?: ReactNode
  suffix?: ReactNode
  wrapperClassName?: string
}

export function ClearableInput({
  label,
  cmdk = false,
  onClear,
  prefix,
  suffix,
  wrapperClassName,
  className,
  id,
  value,
  defaultValue,
  disabled,
  onChange,
  onKeyDown,
  ref,
  ...props
}: ClearableInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const innerRef = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => innerRef.current as HTMLInputElement)

  const [innerValue, setInnerValue] = useState(() =>
    defaultValue !== undefined ? String(defaultValue) : ""
  )
  const currentValue = value !== undefined ? String(value) : innerValue
  const hasValue = currentValue.length > 0

  useEffect(() => {
    if (!cmdk || disabled) return
    function handleWindowKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        innerRef.current?.focus()
      }
    }
    window.addEventListener("keydown", handleWindowKeyDown)
    return () => window.removeEventListener("keydown", handleWindowKeyDown)
  }, [cmdk, disabled])

  function clearInput() {
    const el = innerRef.current
    if (el) {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
      setter?.call(el, "")
      el.dispatchEvent(new Event("input", { bubbles: true }))
      el.focus()
    }
    if (value === undefined) setInnerValue("")
    onClear?.()
  }

  const control = (
    <InputGroup
      data-slot="clearable-input"
      data-disabled={disabled ? "true" : undefined}
      className={cn(
        "rounded-(--ui-radius-control) has-[[data-slot=input-group-control]:focus-visible]:ring-(length:--ui-focus-ring)",
        wrapperClassName
      )}
    >
      {prefix ? <InputGroupAddon>{prefix}</InputGroupAddon> : null}
      <InputGroupInput
        ref={innerRef}
        id={inputId}
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        className={className}
        onChange={(e) => {
          if (value === undefined) setInnerValue(e.target.value)
          onChange?.(e)
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && hasValue && !disabled) {
            e.preventDefault()
            e.stopPropagation()
            clearInput()
          }
          onKeyDown?.(e)
        }}
        {...props}
      />
      {hasValue && !disabled ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear"
            onClick={clearInput}
          >
            <XIcon aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      ) : cmdk || suffix ? (
        <InputGroupAddon align="inline-end">
          {suffix}
          {cmdk ? <Kbd>⌘K</Kbd> : null}
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  )

  if (label == null) return control

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={inputId}>{label}</Label>
      {control}
    </div>
  )
}

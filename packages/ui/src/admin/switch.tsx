"use client"

import * as React from "react"
import { cn } from "../cn"
import { ToggleGroup, ToggleGroupItem } from "../toggle-group"

export type SwitchSize = "small" | "medium" | "large"

const SwitchSizeContext = React.createContext<SwitchSize>("medium")

function findInitialChecked(children: React.ReactNode): { checked?: string; defaultChecked?: string } {
  let checked: string | undefined
  let defaultChecked: string | undefined

  function walk(nodes: React.ReactNode) {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return
      const props = child.props as {
        value?: string
        checked?: boolean
        defaultChecked?: boolean
        children?: React.ReactNode
      }
      if (child.type === SwitchControl && props.value !== undefined) {
        if (props.checked) checked = props.value
        if (props.defaultChecked && defaultChecked === undefined) defaultChecked = props.value
      } else if (props.children) {
        walk(props.children)
      }
    })
  }

  walk(children)
  return { checked, defaultChecked }
}

export type SwitchProps = {
  name?: string
  size?: SwitchSize
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  onValueChange?: (value: string) => void
  disabled?: boolean
  fullWidth?: boolean
  className?: string
  style?: React.CSSProperties
  "aria-label"?: string
  "aria-labelledby"?: string
  children?: React.ReactNode
}

export function Switch({
  name,
  size = "medium",
  value,
  defaultValue,
  onChange,
  onValueChange,
  disabled,
  fullWidth = false,
  className,
  style,
  children,
  ...props
}: SwitchProps) {
  const discovered = React.useMemo(() => findInitialChecked(children), [children])
  const resolvedValue = value ?? discovered.checked
  // Always controlled: an uncontrolled single group lets a second click clear the selection.
  const [innerValue, setInnerValue] = React.useState(defaultValue ?? discovered.defaultChecked ?? "")
  const isFullWidth = fullWidth || style?.width === "100%"

  return (
    <SwitchSizeContext.Provider value={size}>
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={0.5}
        value={resolvedValue ?? innerValue}
        disabled={disabled}
        aria-label={props["aria-label"] ?? (props["aria-labelledby"] ? undefined : name ?? "Options")}
        aria-labelledby={props["aria-labelledby"]}
        onValueChange={(next) => {
          if (!next) return
          setInnerValue(next)
          onValueChange?.(next)
          onChange?.(next)
        }}
        style={style}
        className={cn(
          "min-w-0 rounded-(--ui-radius-control) bg-muted p-0.5 border border-border",
          isFullWidth && "w-full [&>*]:flex-1",
          className
        )}
        {...props}
      >
        {children}
      </ToggleGroup>
    </SwitchSizeContext.Provider>
  )
}

export type SwitchControlProps = Omit<React.ComponentProps<typeof ToggleGroupItem>, "size" | "value" | "children"> & {
  children?: React.ReactNode
  label?: string
  icon?: React.ReactNode
  value: string
  defaultChecked?: boolean
  checked?: boolean
  size?: SwitchSize
  name?: string
}

const CONTROL_SIZES: Record<SwitchSize, string> = {
  small: "h-6 px-2 text-xs pointer-coarse:h-8",
  medium: "h-7 px-3 text-sm pointer-coarse:h-9",
  large: "h-8 px-3.5 text-sm pointer-coarse:h-10",
}

export function SwitchControl({
  label,
  icon,
  value,
  defaultChecked: _defaultChecked,
  checked: _checked,
  size,
  name: _name,
  className,
  children,
  ...props
}: SwitchControlProps) {
  const inheritedSize = React.useContext(SwitchSizeContext)
  const resolvedSize = size ?? inheritedSize

  return (
    <ToggleGroupItem
      value={value}
      aria-label={props["aria-label"] ?? (icon && label ? label : icon && !children ? value : undefined)}
      className={cn(
        "min-w-0 rounded-[calc(var(--ui-radius-control)-2px)] border-0 bg-transparent text-muted-foreground transition-none data-pressed:bg-background data-pressed:text-foreground",
        CONTROL_SIZES[resolvedSize],
        className
      )}
      {...props}
    >
      {icon ? (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {icon && label ? <span className="sr-only">{label}</span> : null}
      {!icon && label ? <span className="min-w-0 truncate">{label}</span> : null}
      {children}
    </ToggleGroupItem>
  )
}

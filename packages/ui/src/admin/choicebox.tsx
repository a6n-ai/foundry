"use client"

import { createContext, useContext, useId, type ReactNode } from "react"

import { Checkbox } from "../checkbox"
import { cn } from "../cn"
import { RadioGroup, RadioGroupItem } from "../radio-group"

type Group = { name?: string; disabled: boolean; selected?: string[]; toggle?: (value: string, checked: boolean) => void }

const GroupContext = createContext<Group>({ disabled: false })

export function ChoiceboxGroup({
  label,
  showLabel = false,
  name,
  disabled = false,
  className,
  listClassName,
  children,
  ...props
}: {
  label: string
  showLabel?: boolean
  name?: string
  disabled?: boolean
  className?: string
  listClassName?: string
  children: ReactNode
} & (
  | { type?: "radio"; value: string; onChange: (value: string) => void }
  | { type: "checkbox"; value: string[]; onChange: (value: string[]) => void }
)) {
  const id = useId()
  const list = cn("flex flex-col gap-3", listClassName)
  const group: Group = { name, disabled }
  if (props.type === "checkbox") {
    const { value, onChange } = props
    group.selected = value
    group.toggle = (item, checked) => onChange(checked ? [...value, item] : value.filter((v) => v !== item))
  }
  return (
    <div data-slot="choicebox-group" className={cn("grid min-w-0 gap-2", className)}>
      <div id={id} className={showLabel ? "text-sm font-medium" : "sr-only"}>
        {label}
      </div>
      <GroupContext.Provider value={group}>
        {props.type === "checkbox" ? (
          <div role="group" aria-labelledby={id} className={list}>
            {children}
          </div>
        ) : (
          <RadioGroup aria-labelledby={id} name={name} value={props.value} onValueChange={(next) => (props.onChange as (value: string) => void)(next)} disabled={disabled} className={list}>
            {children}
          </RadioGroup>
        )}
      </GroupContext.Provider>
    </div>
  )
}

export function ChoiceboxGroupItem({
  value,
  title,
  description,
  disabled = false,
  className,
}: {
  value: string
  title: string
  description?: string
  disabled?: boolean
  className?: string
}) {
  const group = useContext(GroupContext)
  return (
    <label
      data-slot="choicebox-item"
      className={cn(
        "flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-(--ui-radius-card) border bg-card p-3 has-data-checked:border-primary has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50",
        className
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        {description ? <span className="block text-sm wrap-break-word text-muted-foreground">{description}</span> : null}
      </span>
      {group.selected ? (
        <Checkbox
          name={group.name}
          value={value}
          checked={group.selected.includes(value)}
          disabled={group.disabled || disabled}
          onCheckedChange={(checked) => group.toggle?.(value, checked === true)}
        />
      ) : (
        <RadioGroupItem value={value} disabled={disabled} />
      )}
    </label>
  )
}

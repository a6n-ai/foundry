"use client"

import * as React from "react"
import { cn } from "../cn"
import {
  Tabs as BaseTabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  tabsListVariants,
} from "../tabs"
import { Tooltip } from "./tooltip"

export type TabItem = {
  title: React.ReactNode
  value: string
  icon?: React.ReactNode
  disabled?: boolean
  tooltip?: React.ReactNode
}

export type TabsProps = Omit<React.ComponentProps<typeof BaseTabs>, "onValueChange" | "children"> & {
  children?: React.ReactNode
  tabs?: TabItem[]
  selected?: string
  setSelected?: (value: string) => void
  onValueChange?: (value: string) => void
  disabled?: boolean
  variant?: "default" | "secondary"
  "aria-label"?: string
}

export function Tabs({
  tabs,
  selected,
  setSelected,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  variant = "default",
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: TabsProps) {
  const currentValue = selected ?? value

  function handleValueChange(next: string | number | null) {
    if (next === null) return
    const str = String(next)
    setSelected?.(str)
    onValueChange?.(str)
  }

  return (
    <BaseTabs
      value={currentValue}
      defaultValue={defaultValue}
      onValueChange={handleValueChange}
      className={cn("min-w-0", className)}
      {...props}
    >
      {tabs ? (
        <TabsList
          aria-label={ariaLabel ?? "Tabs"}
          variant={variant === "secondary" ? "default" : "line"}
        >
          {tabs.map((tab) => {
            const isDisabled = disabled || Boolean(tab.disabled)
            const trigger = (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                disabled={isDisabled}
                className="min-w-0 transition-none data-disabled:opacity-50"
              >
                {tab.icon ? (
                  <span className="inline-flex shrink-0 items-center" aria-hidden="true">
                    {tab.icon}
                  </span>
                ) : null}
                <span className="min-w-0 truncate">{tab.title}</span>
              </TabsTrigger>
            )

            return tab.tooltip ? (
              <Tooltip key={tab.value} text={tab.tooltip}>
                {trigger}
              </Tooltip>
            ) : (
              trigger
            )
          })}
        </TabsList>
      ) : null}
      {children}
    </BaseTabs>
  )
}

export { TabsList, TabsTrigger, TabsContent, tabsListVariants }

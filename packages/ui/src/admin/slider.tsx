"use client"

import * as React from "react"
import { cn } from "../cn"
import { Slider as BaseSlider } from "../slider"
import { Input } from "./input"
import { Label } from "./label"

export type SliderProps = Omit<React.ComponentProps<typeof BaseSlider>, "onValueChange" | "onValueCommit"> & {
  label?: React.ReactNode
  showStartInput?: boolean
  showEndInput?: boolean
  onValueChange?: (value: number[]) => void
  onValueCommit?: (value: number[]) => void
  onValueCommitted?: (value: number[]) => void
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

export function Slider({
  label,
  showStartInput = false,
  showEndInput = false,
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  onValueChange,
  onValueCommit,
  onValueCommitted,
  className,
  ...props
}: SliderProps) {
  const labelId = React.useId()
  const [innerValue, setInnerValue] = React.useState<number[]>(
    () => value ?? defaultValue ?? (showStartInput || showEndInput ? [min, max] : [50])
  )
  const current = value ?? innerValue

  function handleChange(next: number[]) {
    if (value === undefined) setInnerValue(next)
    onValueChange?.(next)
  }

  function handleCommit(next: number[]) {
    onValueCommit?.(next)
    onValueCommitted?.(next)
  }

  function updateEndpoint(index: number, raw: string) {
    const parsed = Number(raw)
    if (Number.isNaN(parsed)) return
    const next = [...current]
    next[index] = clamp(parsed, min, max)
    handleChange(next)
    handleCommit(next)
  }

  const slider = (
    <BaseSlider
      value={value ?? (showStartInput || showEndInput ? current : undefined)}
      defaultValue={value === undefined && !showStartInput && !showEndInput ? defaultValue ?? [50] : undefined}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      aria-labelledby={label && !props["aria-label"] ? labelId : props["aria-labelledby"]}
      onValueChange={(next) => handleChange(next as number[])}
      onValueCommit={(next) => handleCommit(next as number[])}
      className={cn("min-w-0 flex-1", className)}
      {...props}
    />
  )

  return (
    <div className="grid min-w-0 gap-2">
      {label ? (
        <div className="flex items-center justify-between gap-2">
          <Label id={labelId} value={label} />
          <span className="text-xs text-muted-foreground tabular-nums">
            {current.join(" – ")}
          </span>
        </div>
      ) : null}
      <div className="flex min-w-0 items-center gap-3">
        {showStartInput ? (
          <Input
            type="number"
            size="small"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-label="Minimum value"
            value={current[0] ?? min}
            onChange={(e) => updateEndpoint(0, e.target.value)}
            className="w-20 tabular-nums"
          />
        ) : null}
        {slider}
        {showEndInput ? (
          <Input
            type="number"
            size="small"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-label="Maximum value"
            value={current[current.length - 1] ?? max}
            onChange={(e) => updateEndpoint(current.length - 1, e.target.value)}
            className="w-20 tabular-nums"
          />
        ) : null}
      </div>
    </div>
  )
}

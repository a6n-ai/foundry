"use client"

import type { ReactNode } from "react"
import { SearchIcon } from "lucide-react"
import { cn } from "../cn"
import { ClearableInput, type ClearableInputProps } from "./clearable-input"
import { Spinner } from "./spinner"

export type SearchInputProps = ClearableInputProps & {
  loading?: boolean
  prefix?: ReactNode
  onValueChange?: (value: string) => void
}

export function SearchInput({
  loading = false,
  prefix,
  type = "search",
  placeholder = "Search",
  className,
  wrapperClassName,
  onChange,
  onValueChange,
  onClear,
  ...props
}: SearchInputProps) {
  const leading = loading ? (
    <Spinner size="sm" aria-hidden="true" />
  ) : (
    prefix ?? <SearchIcon aria-hidden="true" />
  )

  return (
    <ClearableInput
      type={type}
      placeholder={placeholder}
      aria-label={props["aria-label"] ?? (typeof placeholder === "string" ? placeholder : "Search")}
      prefix={leading}
      className={cn("[&::-webkit-search-cancel-button]:hidden", className)}
      wrapperClassName={cn("rounded-(--ui-radius-badge)", wrapperClassName)}
      onChange={(e) => {
        onChange?.(e)
        onValueChange?.(e.target.value)
      }}
      onClear={() => {
        onClear?.()
        onValueChange?.("")
      }}
      {...props}
    />
  )
}

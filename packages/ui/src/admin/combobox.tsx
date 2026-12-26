"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react"
import { cn } from "../cn"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../input-group"

export type ComboboxSize = "small" | "medium" | "large"

type OptionEntry = {
  value: string
  label: string
  disabled: boolean
}

type ComboboxContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
  query: string
  setQuery: (query: string) => void
  isFiltering: boolean
  setIsFiltering: (filtering: boolean) => void
  selectedValue: string | null
  selectOption: (value: string) => void
  clearSelection: () => void
  highlightedValue: string | null
  setHighlightedValue: (value: string | null) => void
  visibleOptions: OptionEntry[]
  registerOption: (entry: OptionEntry) => () => void
  registerLabel: (value: string, label: string) => void
  getLabel: (value: string | null) => string
  listboxId: string
  inputId: string
  ariaLabel?: string
  placeholder?: string
  disabled: boolean
  errored: boolean
  clearable: boolean
  size: ComboboxSize
}

const ComboboxContext = createContext<ComboboxContextValue | null>(null)

function useComboboxContext(): ComboboxContextValue {
  const ctx = useContext(ComboboxContext)
  if (!ctx) throw new Error("Combobox subcomponents must be rendered inside <Combobox>")
  return ctx
}

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(extractText).join("")
  if (node && typeof node === "object" && "props" in node) {
    const props = node.props as { children?: ReactNode }
    return extractText(props.children)
  }
  return ""
}

export type ComboboxProps = {
  value?: string | null
  defaultValue?: string | null
  onChange?: (value: string | null) => void
  "aria-label"?: string
  id?: string
  placeholder?: string
  disabled?: boolean
  errored?: boolean
  width?: number | string
  size?: ComboboxSize
  clearable?: boolean
  className?: string
  children: ReactNode
}

export function Combobox({
  value: controlledValue,
  defaultValue = null,
  onChange,
  "aria-label": ariaLabel,
  id,
  placeholder,
  disabled = false,
  errored = false,
  width,
  size = "medium",
  clearable = false,
  className,
  children,
}: ComboboxProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const listboxId = `${generatedId}-listbox`
  const containerRef = useRef<HTMLDivElement>(null)

  const [innerValue, setInnerValue] = useState<string | null>(defaultValue)
  const selectedValue = controlledValue !== undefined ? controlledValue : innerValue

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [isFiltering, setIsFiltering] = useState(false)
  const [highlightedValue, setHighlightedValue] = useState<string | null>(null)
  const [visibleOptions, setVisibleOptions] = useState<OptionEntry[]>([])
  const labelMapRef = useRef<Map<string, string>>(new Map())

  const registerLabel = useCallback((val: string, label: string) => {
    labelMapRef.current.set(val, label)
  }, [])

  const getLabel = useCallback((val: string | null) => {
    if (val == null || val === "") return ""
    return labelMapRef.current.get(val) ?? val
  }, [])

  const registerOption = useCallback((entry: OptionEntry) => {
    setVisibleOptions((prev) => {
      const idx = prev.findIndex((o) => o.value === entry.value)
      if (idx >= 0) {
        const existing = prev[idx]
        if (existing.label === entry.label && existing.disabled === entry.disabled) return prev
        const next = [...prev]
        next[idx] = entry
        return next
      }
      return [...prev, entry]
    })
    return () => {
      setVisibleOptions((prev) => prev.filter((o) => o.value !== entry.value))
    }
  }, [])

  // visibleOptions: options that load after the value is set bring their labels with them.
  useEffect(() => {
    if (!isFiltering) {
      setQuery(getLabel(selectedValue))
    }
  }, [selectedValue, isFiltering, getLabel, visibleOptions])

  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
        setIsFiltering(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [])

  const selectOption = useCallback(
    (nextValue: string) => {
      if (controlledValue === undefined) setInnerValue(nextValue)
      setIsFiltering(false)
      setQuery(getLabel(nextValue))
      setOpen(false)
      onChange?.(nextValue)
    },
    [controlledValue, getLabel, onChange]
  )

  const clearSelection = useCallback(() => {
    if (controlledValue === undefined) setInnerValue(null)
    setIsFiltering(false)
    setQuery("")
    onChange?.(null)
  }, [controlledValue, onChange])

  const ctx = useMemo<ComboboxContextValue>(
    () => ({
      open,
      setOpen,
      query,
      setQuery,
      isFiltering,
      setIsFiltering,
      selectedValue,
      selectOption,
      clearSelection,
      highlightedValue,
      setHighlightedValue,
      visibleOptions,
      registerOption,
      registerLabel,
      getLabel,
      listboxId,
      inputId,
      ariaLabel,
      placeholder,
      disabled,
      errored,
      clearable,
      size,
    }),
    [
      open,
      query,
      isFiltering,
      selectedValue,
      selectOption,
      clearSelection,
      highlightedValue,
      visibleOptions,
      registerOption,
      registerLabel,
      getLabel,
      listboxId,
      inputId,
      ariaLabel,
      placeholder,
      disabled,
      errored,
      clearable,
      size,
    ]
  )

  return (
    <ComboboxContext.Provider value={ctx}>
      <div
        ref={containerRef}
        data-slot="combobox"
        style={width !== undefined ? { width } : undefined}
        className={cn("relative w-full", className)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
          setOpen(false)
          setIsFiltering(false)
        }}
      >
        {children}
      </div>
    </ComboboxContext.Provider>
  )
}

const sizeClasses: Record<ComboboxSize, string> = {
  small: "h-7 text-xs",
  medium: "h-8 text-sm",
  large: "h-9 text-base",
}

export type ComboboxInputProps = Omit<ComponentProps<typeof InputGroupInput>, "size">

export function ComboboxInput({
  className,
  onChange,
  onFocus,
  onKeyDown,
  placeholder: propPlaceholder,
  ...props
}: ComboboxInputProps) {
  const ctx = useComboboxContext()
  const enabled = ctx.visibleOptions.filter((o) => !o.disabled)

  const activeOptionId =
    ctx.open && ctx.highlightedValue
      ? `${ctx.listboxId}-option-${ctx.highlightedValue}`
      : undefined

  return (
    <InputGroup
      data-disabled={ctx.disabled ? "true" : undefined}
      className={cn(
        "rounded-(--ui-radius-control) has-[[data-slot=input-group-control]:focus-visible]:ring-(length:--ui-focus-ring)",
        ctx.errored && "border-destructive has-[[data-slot=input-group-control]:focus-visible]:border-destructive has-[[data-slot=input-group-control]:focus-visible]:ring-destructive",
        sizeClasses[ctx.size]
      )}
    >
      <InputGroupInput
        id={ctx.inputId}
        role="combobox"
        aria-expanded={ctx.open}
        aria-controls={ctx.listboxId}
        aria-autocomplete="list"
        aria-activedescendant={activeOptionId}
        aria-label={props["aria-label"] ?? ctx.ariaLabel}
        aria-invalid={ctx.errored || undefined}
        disabled={ctx.disabled}
        placeholder={propPlaceholder ?? ctx.placeholder}
        value={ctx.query}
        className={className}
        onFocus={(e) => {
          if (!ctx.disabled) ctx.setOpen(true)
          onFocus?.(e)
        }}
        onChange={(e) => {
          ctx.setIsFiltering(true)
          ctx.setQuery(e.target.value)
          ctx.setOpen(true)
          onChange?.(e)
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault()
            if (!ctx.open) {
              ctx.setOpen(true)
              if (enabled[0]) ctx.setHighlightedValue(enabled[0].value)
            } else if (enabled.length > 0) {
              const idx = enabled.findIndex((o) => o.value === ctx.highlightedValue)
              const next = enabled[(idx + 1) % enabled.length]
              ctx.setHighlightedValue(next.value)
            }
          } else if (e.key === "ArrowUp") {
            e.preventDefault()
            if (ctx.open && enabled.length > 0) {
              const idx = enabled.findIndex((o) => o.value === ctx.highlightedValue)
              const next = enabled[(idx - 1 + enabled.length) % enabled.length]
              ctx.setHighlightedValue(next.value)
            }
          } else if (e.key === "Enter" && ctx.open) {
            e.preventDefault()
            const target =
              enabled.find((o) => o.value === ctx.highlightedValue) ?? enabled[0]
            if (target) ctx.selectOption(target.value)
          } else if (e.key === "Escape" && ctx.open) {
            e.preventDefault()
            e.stopPropagation()
            ctx.setOpen(false)
            ctx.setIsFiltering(false)
          }
          onKeyDown?.(e)
        }}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        {ctx.clearable && (ctx.selectedValue || ctx.query) && !ctx.disabled ? (
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear selection"
            onClick={() => ctx.clearSelection()}
          >
            <XIcon aria-hidden="true" />
          </InputGroupButton>
        ) : null}
        <InputGroupButton
          size="icon-xs"
          tabIndex={-1}
          aria-label={ctx.open ? "Close options" : "Open options"}
          disabled={ctx.disabled}
          onClick={() => ctx.setOpen(!ctx.open)}
        >
          <ChevronDownIcon aria-hidden="true" />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

export type ComboboxListProps = {
  emptyMessage?: ReactNode
  maxWidth?: number | string
  className?: string
  children?: ReactNode
}

export function ComboboxList({
  emptyMessage = "No results found.",
  maxWidth,
  className,
  children,
}: ComboboxListProps) {
  const ctx = useComboboxContext()

  return (
    <div
      id={ctx.listboxId}
      role="listbox"
      hidden={!ctx.open}
      aria-hidden={!ctx.open || undefined}
      style={maxWidth !== undefined ? { maxWidth } : undefined}
      className={cn(
        "absolute top-full left-0 z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-(--ui-radius-popup) border border-border bg-popover p-(--ui-select-padding) text-popover-foreground",
        className
      )}
    >
      {children}
      {ctx.open && ctx.visibleOptions.length === 0 ? (
        <div role="status" className="px-3 py-4 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </div>
      ) : null}
    </div>
  )
}

// Keeps the arrow-key highlight visible in a scrolled list.
const scrollIntoList = (el: HTMLDivElement | null) => el?.scrollIntoView?.({ block: "nearest" })

export type ComboboxOptionProps = {
  value: string
  prefix?: ReactNode
  suffix?: ReactNode
  ignoreDefaultHeight?: boolean
  disabled?: boolean
  className?: string
  children: ReactNode
}

export function ComboboxOption({
  value,
  prefix,
  suffix,
  ignoreDefaultHeight = false,
  disabled = false,
  className,
  children,
}: ComboboxOptionProps) {
  const {
    query,
    isFiltering,
    selectedValue,
    highlightedValue,
    listboxId,
    registerLabel,
    registerOption,
    setHighlightedValue,
    selectOption,
  } = useComboboxContext()
  const label = extractText(children).trim() || value

  useEffect(() => {
    registerLabel(value, label)
  }, [registerLabel, value, label])

  const normalizedQuery = query.trim().toLowerCase()
  const matches =
    !isFiltering ||
    normalizedQuery.length === 0 ||
    label.toLowerCase().includes(normalizedQuery) ||
    value.toLowerCase().includes(normalizedQuery)

  useEffect(() => {
    if (!matches) return
    return registerOption({ value, label, disabled })
  }, [registerOption, matches, value, label, disabled])

  if (!matches) return null

  const isSelected = selectedValue === value
  const isHighlighted = highlightedValue === value

  return (
    <div
      ref={isHighlighted ? scrollIntoList : undefined}
      id={`${listboxId}-option-${value}`}
      role="option"
      aria-selected={isSelected}
      aria-disabled={disabled || undefined}
      data-highlighted={isHighlighted ? "" : undefined}
      onMouseEnter={() => {
        if (!disabled) setHighlightedValue(value)
      }}
      onMouseDown={(e) => {
        e.preventDefault()
        if (!disabled) selectOption(value)
      }}
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-(--ui-menu-item-radius) px-2 py-1.5 text-(length:--ui-select-item-size) outline-hidden select-none",
        !ignoreDefaultHeight && "min-h-(--ui-select-item-height)",
        isHighlighted && "bg-(--ui-select-highlight) text-(color:--ui-select-highlight-fg)",
        disabled && "pointer-events-none opacity-50",
        className
      )}
    >
      {prefix ? <span aria-hidden="true" className="shrink-0 [&_svg]:size-4">{prefix}</span> : null}
      <span className="min-w-0 flex-1">{children}</span>
      {suffix ? <span aria-hidden="true" className="shrink-0 [&_svg]:size-4">{suffix}</span> : null}
      {isSelected ? <CheckIcon aria-hidden="true" className="size-4 shrink-0" /> : null}
    </div>
  )
}

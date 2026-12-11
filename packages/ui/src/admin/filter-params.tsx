"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import { ArrowLeftIcon, PlusIcon, SparklesIcon, XIcon } from "lucide-react"
import { Badge } from "../badge"
import { Button } from "../button"
import { Checkbox } from "../checkbox"
import { cn } from "../cn"
import { Input } from "../input"
import { Popover, PopoverContent, PopoverTrigger } from "../popover"
import { ContextCardTrigger } from "./context-card"
import { useConsoleRouter, type ConsoleRouter, type ConsoleSearch } from "./router"
import { Spinner } from "./spinner"

export type DateRangePreset = {
  label: string
  range: () => { from: Date; to: Date }
}

export type DateRangeValue =
  | { kind: "preset"; preset: DateRangePreset; from: Date; to: Date }
  | { kind: "custom"; from: Date; to: Date }

export type SearchParamsRecord = Record<string, string | string[] | undefined>

type BaseFilterParam<T> = {
  key: string
  label: (value: T | undefined) => string
  encode: (value: T | undefined) => Record<string, string | undefined>
  decode: (params: SearchParamsRecord) => T | undefined
  persistent?: boolean
  default?: T
  suggestion?: () => T | undefined
}

export type SelectFilterParam<T = string> = BaseFilterParam<T> & {
  type: "select"
  options: readonly T[] | (() => readonly T[])
  optionLabel?: (value: T) => string
}

export type MultiSelectFilterParam<T = string> = BaseFilterParam<T[]> & {
  type: "multi-select"
  options: readonly T[]
  optionLabel?: (value: T) => string
}

export type DateRangeFilterParam = BaseFilterParam<DateRangeValue> & {
  type: "date-range"
  presets: DateRangePreset[]
}

export type BooleanFilterParam = BaseFilterParam<boolean> & {
  type: "boolean"
  description?: string
}

export type ReadonlyFilterParam<T = string> = {
  key: string
  type: "readonly"
  note?: string
  label: (value: T | undefined) => string
  encode: (value: T | undefined) => Record<string, string | undefined>
  decode: (params: SearchParamsRecord) => T | undefined
}

export type FilterParam<T = any> =
  | SelectFilterParam<T>
  | MultiSelectFilterParam<T>
  | DateRangeFilterParam
  | BooleanFilterParam
  | ReadonlyFilterParam<T>

export function encodeDateRangeValue(value: DateRangeValue | undefined): string | undefined {
  if (!value) return undefined
  if (value.kind === "preset") return `preset:${value.preset.label}`
  return `${value.from.toISOString()}..${value.to.toISOString()}`
}

// `new Date("YYYY-MM-DD")` is UTC midnight; a picked day means the local one.
function parseDay(raw: string, endOfDay = false): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return new Date(raw)
  return new Date(`${raw}T${endOfDay ? "23:59:59.999" : "00:00:00"}`)
}

export function decodeDateRangeValue(
  raw: unknown,
  presets: DateRangePreset[] = []
): DateRangeValue | undefined {
  if (typeof raw !== "string" || !raw) return undefined
  if (raw.startsWith("preset:")) {
    const label = raw.slice("preset:".length)
    const preset = presets.find((p) => p.label === label)
    if (!preset) return undefined
    const { from, to } = preset.range()
    return { kind: "preset", preset, from, to }
  }
  const parts = raw.split("..")
  if (parts.length !== 2) return undefined
  const from = parseDay(parts[0])
  const to = parseDay(parts[1], true)
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return undefined
  return { kind: "custom", from, to }
}

const standaloneListeners = new Set<() => void>()

function subscribeStandaloneSearch(listener: () => void) {
  standaloneListeners.add(listener)
  if (typeof window !== "undefined") {
    window.addEventListener("popstate", listener)
  }
  return () => {
    standaloneListeners.delete(listener)
    if (typeof window !== "undefined") {
      window.removeEventListener("popstate", listener)
    }
  }
}

function getStandaloneSearchSnapshot(): string {
  return typeof window !== "undefined" ? window.location.search : ""
}

function writeStandaloneSearch(next: URLSearchParams) {
  if (typeof window === "undefined") return
  const qs = next.toString()
  const url = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`
  window.history.replaceState(window.history.state, "", url)
  for (const listener of standaloneListeners) listener()
}

function searchToUrlParams(search: ConsoleSearch): URLSearchParams {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(search)) {
    if (typeof v === "string") params.set(k, v)
    else if (typeof v === "number" || typeof v === "boolean") params.set(k, String(v))
    else if (Array.isArray(v)) {
      for (const item of v) {
        if (item != null) params.append(k, String(item))
      }
    }
  }
  return params
}

function urlParamsToRecord(params: URLSearchParams): SearchParamsRecord {
  const record: SearchParamsRecord = {}
  for (const key of params.keys()) {
    const all = params.getAll(key)
    record[key] = all.length > 1 ? all : all[0]
  }
  return record
}

export function useSearchParamState(): [URLSearchParams, (next: URLSearchParams) => void] {
  let router: ConsoleRouter | null = null
  try {
    router = useConsoleRouter()
  } catch {
    router = null
  }
  const hasRouterRef = useRef(router !== null)
  const standaloneRaw = useSyncExternalStore(
    subscribeStandaloneSearch,
    getStandaloneSearchSnapshot,
    () => ""
  )

  const routerSearch = hasRouterRef.current && router ? router.useSearch() : null
  const routerNavigate = hasRouterRef.current && router ? router.useNavigate() : null

  const searchParams = useMemo(
    () => (routerSearch ? searchToUrlParams(routerSearch) : new URLSearchParams(standaloneRaw)),
    [routerSearch, standaloneRaw]
  )

  const setSearchParams = useCallback(
    (next: URLSearchParams) => {
      if (routerNavigate) {
        // Only changed keys are written: the rest of the search keeps its numbers, booleans and objects.
        const changed = [...new Set([...searchParams.keys(), ...next.keys()])].filter(
          (key) => JSON.stringify(searchParams.getAll(key)) !== JSON.stringify(next.getAll(key))
        )
        routerNavigate({
          search: (prev) => {
            const merged = { ...prev }
            for (const key of changed) {
              const all = next.getAll(key)
              if (all.length === 0) delete merged[key]
              else merged[key] = all.length > 1 ? all : all[0]
            }
            return merged
          },
          replace: true,
        })
        return
      }
      writeStandaloneSearch(next)
    },
    [routerNavigate, searchParams]
  )

  return [searchParams, setSearchParams]
}

export function useFilterParam<T>(
  param: FilterParam<T>
): [T | undefined, (next: T | undefined) => void] {
  const [searchParams, setSearchParams] = useSearchParamState()
  const record = useMemo(() => urlParamsToRecord(searchParams), [searchParams])
  const value = useMemo(() => param.decode(record) as T | undefined, [param, record])

  const setValue = useCallback(
    (next: T | undefined) => {
      const updated = new URLSearchParams(searchParams)
      const encoded = param.encode(next as never)
      for (const [k, v] of Object.entries(encoded)) {
        if (v === undefined) updated.delete(k)
        else updated.set(k, v)
      }
      setSearchParams(updated)
    },
    [param, searchParams, setSearchParams]
  )

  return [value, setValue]
}

function isTypingTarget(el: HTMLElement | null): boolean {
  if (!el) return false
  return (
    el.isContentEditable === true ||
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT"
  )
}

function isPromiseLike<T>(val: unknown): val is Promise<T> {
  return (
    typeof val === "object" &&
    val !== null &&
    "then" in val &&
    typeof (val as { then?: unknown }).then === "function"
  )
}

function ReadonlyPill({
  param,
  rawValue,
}: {
  param: ReadonlyFilterParam<any>
  rawValue: unknown
}) {
  const [resolved, setResolved] = useState<unknown>(() =>
    isPromiseLike(rawValue) ? undefined : rawValue
  )
  const [pending, setPending] = useState(() => isPromiseLike(rawValue))

  useEffect(() => {
    if (!isPromiseLike(rawValue)) {
      setResolved(rawValue)
      setPending(false)
      return
    }
    let cancelled = false
    setPending(true)
    Promise.resolve(rawValue).then(
      (val) => {
        if (!cancelled) {
          setResolved(val)
          setPending(false)
        }
      },
      () => {
        if (!cancelled) setPending(false)
      }
    )
    return () => {
      cancelled = true
    }
  }, [rawValue])

  const pill = (
    <Badge
      variant="outline"
      className="h-7 gap-1.5 rounded-(--ui-radius-badge) px-2.5 text-xs font-normal"
    >
      <span className="text-muted-foreground">{param.key}:</span>
      {pending ? (
        <Spinner size="sm" aria-label={`Loading ${param.key}`} />
      ) : (
        <span className="font-medium text-foreground">{param.label(resolved)}</span>
      )}
    </Badge>
  )

  if (!param.note) return pill

  return (
    <ContextCardTrigger side="bottom" align="start" content={param.note}>
      {pill}
    </ContextCardTrigger>
  )
}

function FilterOptionsEditor({
  param,
  value,
  onApply,
  onBack,
}: {
  param: Exclude<FilterParam<any>, ReadonlyFilterParam<any> | BooleanFilterParam>
  value: any
  onApply: (next: any) => void
  onBack?: () => void
}) {
  const [search, setSearch] = useState("")
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")
  const q = search.trim().toLowerCase()

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1.5 border-b border-border pb-1.5">
        {onBack ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Back to filters"
            onClick={onBack}
          >
            <ArrowLeftIcon aria-hidden="true" />
          </Button>
        ) : null}
        <span className="text-xs font-medium text-foreground">{param.key}</span>
      </div>
      <Input
        aria-label={`Search ${param.key}`}
        placeholder={`Filter ${param.key}...`}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="max-h-56 overflow-y-auto grid gap-0.5">
        {param.type === "select" ? (
          <>
            {!(param.persistent && param.default !== undefined) ? (
              <button
                type="button"
                onClick={() => onApply(undefined)}
                className={cn(
                  "flex items-center justify-between rounded-(--ui-menu-item-radius) px-2 py-1.5 text-left text-xs hover:bg-muted",
                  value === undefined && "bg-muted font-medium"
                )}
              >
                <span>{param.label(undefined)}</span>
              </button>
            ) : null}
            {(typeof param.options === "function" ? param.options() : param.options)
              .filter((opt) => {
                const label = param.optionLabel ? param.optionLabel(opt) : String(opt)
                return !q || label.toLowerCase().includes(q)
              })
              .map((opt) => {
                const label = param.optionLabel ? param.optionLabel(opt) : String(opt)
                return (
                  <button
                    key={String(opt)}
                    type="button"
                    onClick={() => onApply(opt)}
                    className={cn(
                      "flex items-center justify-between rounded-(--ui-menu-item-radius) px-2 py-1.5 text-left text-xs hover:bg-muted",
                      value === opt && "bg-muted font-medium"
                    )}
                  >
                    <span className="truncate">{label}</span>
                  </button>
                )
              })}
          </>
        ) : param.type === "multi-select" ? (
          param.options
            .filter((opt) => {
              const label = param.optionLabel ? param.optionLabel(opt) : String(opt)
              return !q || label.toLowerCase().includes(q)
            })
            .map((opt) => {
              const label = param.optionLabel ? param.optionLabel(opt) : String(opt)
              const current: any[] = Array.isArray(value) ? value : []
              const checked = current.includes(opt)
              return (
                <label
                  key={String(opt)}
                  className="flex cursor-pointer items-center gap-2 rounded-(--ui-menu-item-radius) px-2 py-1.5 text-xs hover:bg-muted"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => {
                      const next = checked
                        ? current.filter((x) => x !== opt)
                        : [...current, opt]
                      onApply(next)
                    }}
                  />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                </label>
              )
            })
        ) : (
          <div className="grid gap-1.5">
            {param.presets
              .filter((preset) => !q || preset.label.toLowerCase().includes(q))
              .map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    const { from, to } = preset.range()
                    onApply({ kind: "preset", preset, from, to })
                  }}
                  className={cn(
                    "flex items-center justify-between rounded-(--ui-menu-item-radius) px-2 py-1.5 text-left text-xs hover:bg-muted",
                    value?.kind === "preset" && value.preset.label === preset.label && "bg-muted font-medium"
                  )}
                >
                  <span>{preset.label}</span>
                </button>
              ))}
            <div className="mt-1 grid gap-1 border-t border-border pt-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">Custom range</span>
              <div className="grid grid-cols-2 gap-1">
                <Input
                  type="date"
                  aria-label="From date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                />
                <Input
                  type="date"
                  aria-label="To date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={!customFrom || !customTo}
                onClick={() => {
                  const from = parseDay(customFrom)
                  const to = parseDay(customTo, true)
                  if (!Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime())) {
                    onApply({ kind: "custom", from, to })
                  }
                }}
              >
                Apply range
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export type FilterParamsAi = {
  isThinking: boolean
  onAbort: () => void
  onQuery: (query: string) => Promise<number | void> | number | void
}

export type FilterParamsBarProps = {
  params: FilterParam<any>[]
  openOnPageSearchShortcut?: boolean
  ai?: FilterParamsAi
  readonlyValues?: Record<string, unknown | Promise<unknown>>
  className?: string
  children?: ReactNode
}

export function FilterParamsBar({
  params,
  openOnPageSearchShortcut = true,
  ai,
  readonlyValues,
  className,
  children,
}: FilterParamsBarProps) {
  const [searchParams, setSearchParams] = useSearchParamState()
  const record = useMemo(() => urlParamsToRecord(searchParams), [searchParams])
  const [addOpen, setAddOpen] = useState(false)
  const [filterQuery, setFilterQuery] = useState("")
  const [pickingParamKey, setPickingParamKey] = useState<string | null>(null)
  const [openPillKey, setOpenPillKey] = useState<string | null>(null)

  useEffect(() => {
    if (!openOnPageSearchShortcut) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return
      if (isTypingTarget(document.activeElement as HTMLElement | null)) return
      e.preventDefault()
      setAddOpen(true)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [openOnPageSearchShortcut])

  const applyParamValue = useCallback(
    (param: FilterParam<any>, nextValue: unknown) => {
      const updated = new URLSearchParams(searchParams)
      const encoded = param.encode(nextValue as never)
      for (const [k, v] of Object.entries(encoded)) {
        if (v === undefined) updated.delete(k)
        else updated.set(k, v)
      }
      setSearchParams(updated)
    },
    [searchParams, setSearchParams]
  )

  type InteractiveFilterParam = Exclude<FilterParam<any>, ReadonlyFilterParam<any>>
  const isInteractive = (p: FilterParam<any>): p is InteractiveFilterParam =>
    p.type !== "readonly"

  const persistentParams = params.filter(
    (p): p is InteractiveFilterParam => isInteractive(p) && Boolean(p.persistent)
  )
  const readonlyParams = params.filter(
    (p): p is ReadonlyFilterParam<any> =>
      p.type === "readonly" && readonlyValues != null && p.key in readonlyValues
  )
  const activeOptionalParams = params.filter(
    (p): p is InteractiveFilterParam =>
      isInteractive(p) && !p.persistent && p.decode(record) !== undefined
  )
  const suggestionParams = params.filter(
    (p): p is InteractiveFilterParam =>
      isInteractive(p) &&
      !p.persistent &&
      p.decode(record) === undefined &&
      p.suggestion?.() !== undefined
  )

  const addableParams = params.filter(isInteractive)
  const pickingParam = pickingParamKey
    ? addableParams.find((p) => p.key === pickingParamKey)
    : undefined

  return (
    <div
      data-slot="filter-params-bar"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {persistentParams.map((param) => {
        const val = param.decode(record) ?? param.default
        if (param.type === "boolean") {
          return (
            <Button
              key={param.key}
              type="button"
              variant="outline"
              onClick={() => applyParamValue(param, val ? undefined : true)}
              className="rounded-(--ui-radius-badge)"
            >
              {param.label(val)}
            </Button>
          )
        }
        return (
          <Popover
            key={param.key}
            open={openPillKey === param.key}
            onOpenChange={(next) => setOpenPillKey(next ? param.key : null)}
          >
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-(--ui-radius-badge)"
                />
              }
            >
              <span className="text-muted-foreground">{param.key}:</span>
              <span>{param.label(val)}</span>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-2">
              <FilterOptionsEditor
                param={param}
                value={val}
                onApply={(next) => {
                  applyParamValue(param, next)
                  if (param.type !== "multi-select") setOpenPillKey(null)
                }}
              />
            </PopoverContent>
          </Popover>
        )
      })}

      {readonlyParams.map((param) => (
        <ReadonlyPill
          key={param.key}
          param={param}
          rawValue={readonlyValues?.[param.key]}
        />
      ))}

      {activeOptionalParams.map((param) => {
        const val = param.decode(record)
        if (param.type === "boolean") {
          return (
            <div
              key={param.key}
              className="inline-flex h-7 items-center gap-1 rounded-(--ui-radius-badge) border border-border bg-muted/50 px-2.5 text-xs"
            >
              <button
                type="button"
                onClick={() => applyParamValue(param, undefined)}
                className="font-medium text-foreground"
              >
                {param.label(true)}
              </button>
              <button
                type="button"
                aria-label={`Remove ${param.key} filter`}
                onClick={() => applyParamValue(param, undefined)}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <XIcon aria-hidden="true" className="size-3" />
              </button>
            </div>
          )
        }

        return (
          <div
            key={param.key}
            className="inline-flex h-7 items-center gap-1 rounded-(--ui-radius-badge) border border-border bg-muted/50 pl-2.5 pr-1 text-xs"
          >
            <Popover
              open={openPillKey === param.key}
              onOpenChange={(next) => setOpenPillKey(next ? param.key : null)}
            >
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-left focus-visible:outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring"
                  />
                }
              >
                <span className="text-muted-foreground">{param.key}:</span>
                <span className="font-medium text-foreground">{param.label(val)}</span>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 p-2">
                <FilterOptionsEditor
                  param={param}
                  value={val}
                  onApply={(next) => {
                    applyParamValue(param, next)
                    if (param.type !== "multi-select") setOpenPillKey(null)
                  }}
                />
              </PopoverContent>
            </Popover>
            <button
              type="button"
              aria-label={`Remove ${param.key} filter`}
              onClick={() => applyParamValue(param, undefined)}
              className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <XIcon aria-hidden="true" className="size-3" />
            </button>
          </div>
        )
      })}

      {suggestionParams.map((param) => {
        const suggested = param.suggestion?.()
        if (suggested === undefined) return null
        return (
          <Button
            key={`suggest-${param.key}`}
            type="button"
            variant="outline"
            onClick={() => applyParamValue(param, suggested)}
            className="rounded-(--ui-radius-badge) border-dashed text-muted-foreground hover:text-foreground"
          >
            <PlusIcon aria-hidden="true" className="size-3" />
            <span>
              {param.key}: {param.label(suggested)}
            </span>
          </Button>
        )
      })}

      <Popover
        open={addOpen}
        onOpenChange={(next) => {
          setAddOpen(next)
          if (!next) {
            setPickingParamKey(null)
            setFilterQuery("")
          }
        }}
      >
        <PopoverTrigger
          render={
            <Button type="button" variant="outline">
              <PlusIcon aria-hidden="true" />
              <span>Add Filter</span>
            </Button>
          }
        />
        <PopoverContent align="start" className="w-72 p-2">
          {pickingParam && pickingParam.type !== "boolean" ? (
            <FilterOptionsEditor
              param={pickingParam}
              value={pickingParam.decode(record)}
              onBack={() => setPickingParamKey(null)}
              onApply={(next) => {
                applyParamValue(pickingParam, next)
                if (pickingParam.type !== "multi-select") {
                  setAddOpen(false)
                  setPickingParamKey(null)
                }
              }}
            />
          ) : (
            <div className="grid gap-1.5">
              <Input
                aria-label="Filter parameters"
                placeholder={ai ? "Filter or ask AI..." : "Search filters..."}
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
              />
              {ai ? (
                <div className="flex items-center justify-between gap-2 rounded-(--ui-menu-item-radius) border border-border bg-muted/40 px-2 py-1.5">
                  {ai.isThinking ? (
                    <>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Spinner size="sm" aria-hidden="true" />
                        Thinking...
                      </span>
                      <Button type="button" variant="ghost" onClick={ai.onAbort}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => void ai.onQuery(filterQuery)}
                    >
                      <SparklesIcon aria-hidden="true" />
                      <span>Ask AI{filterQuery ? `: "${filterQuery}"` : ""}</span>
                    </Button>
                  )}
                </div>
              ) : null}
              <div className="max-h-56 overflow-y-auto grid gap-0.5">
                {addableParams
                  .filter(
                    (p) =>
                      !filterQuery.trim() ||
                      p.key.toLowerCase().includes(filterQuery.trim().toLowerCase())
                  )
                  .map((param) => {
                    const isBool = param.type === "boolean"
                    const boolActive = isBool && Boolean(param.decode(record))
                    return (
                      <button
                        key={param.key}
                        type="button"
                        onClick={() => {
                          if (isBool) {
                            applyParamValue(param, boolActive ? undefined : true)
                            setAddOpen(false)
                          } else {
                            setPickingParamKey(param.key)
                          }
                        }}
                        className="flex flex-col items-start rounded-(--ui-menu-item-radius) px-2 py-1.5 text-left text-xs hover:bg-muted"
                      >
                        <span className="font-medium text-foreground">
                          {param.key}
                          {boolActive ? " (On)" : ""}
                        </span>
                        {isBool && param.description ? (
                          <span className="text-[11px] text-muted-foreground">
                            {param.description}
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {children}
    </div>
  )
}

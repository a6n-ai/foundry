"use client"

import { ChevronDownIcon, ChevronRightIcon } from "lucide-react"
import { type ComponentProps, type KeyboardEvent, type ReactNode, useRef, useState } from "react"

import { cn } from "../cn"

export interface JsonViewProps extends Omit<ComponentProps<"div">, "children"> {
  data: unknown
  defaultExpandDepth?: number
  highlightPattern?: RegExp | null
}

export function makeJsonViewHighlightPattern(terms: string[]): RegExp | null {
  const clean = terms.map((t) => t.trim()).filter(Boolean)
  if (clean.length === 0) return null
  const escaped = clean.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  return new RegExp(escaped.join("|"), "i")
}

function HighlightedText({ text, pattern }: { text: string; pattern?: RegExp | null }) {
  if (!pattern) return <>{text}</>
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`
  const globalRegex = new RegExp(pattern.source, flags)
  const parts: ReactNode[] = []
  let lastIndex = 0
  for (const match of text.matchAll(globalRegex)) {
    const start = match.index ?? 0
    const value = match[0]
    if (value.length === 0) break
    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start))
    }
    parts.push(
      <mark key={`${start}-${value}`} className="rounded-xs bg-primary/15 px-0.5 text-foreground underline decoration-ring">
        {value}
      </mark>
    )
    lastIndex = start + value.length
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return <>{parts.length > 0 ? parts : text}</>
}

function isExpandable(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === "object" && value !== null
}

function formatPrimitive(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value)
  if (value === undefined) return "undefined"
  return String(value)
}

function isSingleLineCandidate(value: unknown): boolean {
  if (!isExpandable(value) || Array.isArray(value)) return false
  const entries = Object.entries(value)
  if (entries.length !== 1) return false
  const [k, v] = entries[0]
  if (isExpandable(v)) return false
  return k.length + formatPrimitive(v).length <= 60
}

function PrimitiveValue({ value, pattern }: { value: unknown; pattern?: RegExp | null }) {
  const text = formatPrimitive(value)
  const tone =
    value === null || value === undefined
      ? "italic text-muted-foreground"
      : typeof value === "boolean" || typeof value === "number"
        ? "font-semibold text-foreground"
        : "text-muted-foreground"
  return (
    <span className={cn("min-w-0 wrap-break-word", tone)}>
      <HighlightedText text={text} pattern={pattern} />
    </span>
  )
}

interface NodeProps {
  label?: string
  value: unknown
  path: string
  depth: number
  defaultExpandDepth: number
  highlightPattern?: RegExp | null
  expandedMap: Record<string, boolean>
  onToggle: (path: string, current: boolean) => void
  focusedPath: string
  onFocusPath: (path: string) => void
  isLast: boolean
}

function JsonNode({
  label,
  value,
  path,
  depth,
  defaultExpandDepth,
  highlightPattern,
  expandedMap,
  onToggle,
  focusedPath,
  onFocusPath,
  isLast,
}: NodeProps) {
  const expandable = isExpandable(value)
  const defaultExpanded = depth < defaultExpandDepth
  const expanded = expandedMap[path] ?? defaultExpanded
  const comma = isLast ? "" : ","
  const focused = focusedPath === path

  const keyEl =
    label !== undefined ? (
      <>
        <span className="font-medium text-foreground">
          &quot;<HighlightedText text={label} pattern={highlightPattern} />&quot;
        </span>
        <span className="text-muted-foreground">: </span>
      </>
    ) : null

  if (!expandable) {
    return (
      <div
        role="treeitem"
        data-json-node="true"
        data-path={path}
        tabIndex={focused ? 0 : -1}
        onFocus={() => onFocusPath(path)}
        className="min-w-0 rounded-xs px-1 outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50"
      >
        {keyEl}
        <PrimitiveValue value={value} pattern={highlightPattern} />
        {comma ? <span className="text-muted-foreground">{comma}</span> : null}
      </div>
    )
  }

  const isArray = Array.isArray(value)
  const entries: [string, unknown][] = isArray
    ? value.map((item, idx) => [String(idx), item])
    : Object.entries(value)
  const openBracket = isArray ? "[" : "{"
  const closeBracket = isArray ? "]" : "}"

  if (entries.length === 0) {
    return (
      <div
        role="treeitem"
        data-json-node="true"
        data-path={path}
        tabIndex={focused ? 0 : -1}
        onFocus={() => onFocusPath(path)}
        className="min-w-0 rounded-xs px-1 outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50"
      >
        {keyEl}
        <span className="text-muted-foreground">
          {openBracket}
          {closeBracket}
          {comma}
        </span>
      </div>
    )
  }

  if (expanded && isSingleLineCandidate(value)) {
    const [singleKey, singleVal] = entries[0]
    return (
      <div
        role="treeitem"
        aria-expanded={expanded}
        data-json-node="true"
        data-path={path}
        tabIndex={focused ? 0 : -1}
        onFocus={() => onFocusPath(path)}
        onClick={(e) => {
          e.stopPropagation()
          onToggle(path, expanded)
        }}
        className="inline-flex min-w-0 max-w-full cursor-pointer flex-wrap items-baseline gap-1 rounded-xs px-1 outline-none hover:bg-muted/60 focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50"
      >
        <ChevronDownIcon className="size-3 shrink-0 self-center text-muted-foreground" aria-hidden="true" />
        {keyEl}
        <span className="text-muted-foreground">{openBracket} </span>
        <span className="font-medium text-foreground">
          &quot;<HighlightedText text={singleKey} pattern={highlightPattern} />&quot;
        </span>
        <span className="text-muted-foreground">: </span>
        <PrimitiveValue value={singleVal} pattern={highlightPattern} />
        <span className="text-muted-foreground">
          {" "}
          {closeBracket}
          {comma}
        </span>
      </div>
    )
  }

  return (
    <div
      role="treeitem"
      aria-expanded={expanded}
      data-json-node="true"
      data-path={path}
      tabIndex={focused ? 0 : -1}
      onFocus={(e) => {
        e.stopPropagation()
        onFocusPath(path)
      }}
      className="min-w-0 rounded-xs outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={label ? `Toggle ${label}` : "Toggle JSON node"}
        onClick={(e) => {
          e.stopPropagation()
          onToggle(path, expanded)
        }}
        className="inline-flex max-w-full items-center gap-1 rounded-xs px-1 text-left outline-none hover:bg-muted/60"
      >
        {expanded ? (
          <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        {keyEl}
        <span className="text-muted-foreground">
          {openBracket}
          {!expanded ? ` … ${entries.length} ${isArray ? (entries.length === 1 ? "item" : "items") : entries.length === 1 ? "key" : "keys"} ${closeBracket}${comma}` : ""}
        </span>
      </button>

      {expanded ? (
        <>
          <div role="group" className="ml-4 border-l border-border pl-2">
            {entries.map(([k, v], i) => (
              <JsonNode
                key={k}
                label={isArray ? undefined : k}
                value={v}
                path={`${path}.${k}`}
                depth={depth + 1}
                defaultExpandDepth={defaultExpandDepth}
                highlightPattern={highlightPattern}
                expandedMap={expandedMap}
                onToggle={onToggle}
                focusedPath={focusedPath}
                onFocusPath={onFocusPath}
                isLast={i === entries.length - 1}
              />
            ))}
          </div>
          <div className="px-1 text-muted-foreground">
            {closeBracket}
            {comma}
          </div>
        </>
      ) : null}
    </div>
  )
}

export function JsonView({ data, defaultExpandDepth = 1, highlightPattern = null, className, onKeyDown, ...props }: JsonViewProps) {
  const treeRef = useRef<HTMLDivElement>(null)
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({})
  const [focusedPath, setFocusedPath] = useState("$")

  function togglePath(path: string, current: boolean) {
    setExpandedMap((prev) => ({ ...prev, [path]: !current }))
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e)
    const root = treeRef.current
    if (!root) return
    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-json-node='true']"))
    const current = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-json-node='true']") ?? null
    const index = current ? nodes.indexOf(current) : -1
    if (index === -1 || !current) return

    const path = current.dataset.path ?? "$"
    const expandedAttr = current.getAttribute("aria-expanded")

    if (e.key === "ArrowDown") {
      e.preventDefault()
      const next = nodes[(index + 1) % nodes.length]
      if (next?.dataset.path) setFocusedPath(next.dataset.path)
      next?.focus()
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      const prev = nodes[(index - 1 + nodes.length) % nodes.length]
      if (prev?.dataset.path) setFocusedPath(prev.dataset.path)
      prev?.focus()
    } else if (e.key === "Home") {
      e.preventDefault()
      const first = nodes[0]
      if (first?.dataset.path) setFocusedPath(first.dataset.path)
      first?.focus()
    } else if (e.key === "End") {
      e.preventDefault()
      const last = nodes[nodes.length - 1]
      if (last?.dataset.path) setFocusedPath(last.dataset.path)
      last?.focus()
    } else if (e.key === "Enter" || e.key === " ") {
      if (expandedAttr !== null) {
        e.preventDefault()
        togglePath(path, expandedAttr === "true")
      }
    } else if (e.key === "ArrowRight") {
      if (expandedAttr === "false") {
        e.preventDefault()
        togglePath(path, false)
      } else if (expandedAttr === "true" && nodes[index + 1]) {
        e.preventDefault()
        const next = nodes[index + 1]
        if (next.dataset.path) setFocusedPath(next.dataset.path)
        next.focus()
      }
    } else if (e.key === "ArrowLeft") {
      if (expandedAttr === "true") {
        e.preventDefault()
        togglePath(path, true)
      } else {
        const parent = current.parentElement?.closest<HTMLElement>("[data-json-node='true']")
        if (parent) {
          e.preventDefault()
          if (parent.dataset.path) setFocusedPath(parent.dataset.path)
          parent.focus()
        }
      }
    }
  }

  return (
    <div
      ref={treeRef}
      data-slot="json-view"
      role="tree"
      aria-label="JSON"
      onKeyDown={handleKeyDown}
      className={cn("inline-block max-w-full min-w-0 align-top font-mono text-xs leading-5 text-foreground select-text", className)}
      {...props}
    >
      <JsonNode
        value={data}
        path="$"
        depth={0}
        defaultExpandDepth={defaultExpandDepth}
        highlightPattern={highlightPattern}
        expandedMap={expandedMap}
        onToggle={togglePath}
        focusedPath={focusedPath}
        onFocusPath={setFocusedPath}
        isLast
      />
    </div>
  )
}

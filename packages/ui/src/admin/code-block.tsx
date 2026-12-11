"use client"

import { useState, type ComponentProps } from "react"
import { FileCodeIcon } from "lucide-react"
import { Badge } from "../badge"
import { Button } from "../button"
import { cn } from "../cn"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../select"
import { Tabs, TabsList, TabsTrigger } from "../tabs"
import { CopyButton } from "./copy-button"

export type CodeBlockSwitcherOption = {
  label: string
  value: string
}

export type CodeBlockSwitcher = {
  options: CodeBlockSwitcherOption[]
  value: string
  onChange: (value: string) => void
}

export type CodeBlockProps = Omit<ComponentProps<"div">, "children"> & {
  children: string
  filename?: string
  language?: string
  syntax?: string
  highlightedLinesNumbers?: number[]
  addedLinesNumbers?: number[]
  removedLinesNumbers?: number[]
  hideLineNumbers?: boolean
  switcher?: CodeBlockSwitcher
  tabs?: CodeBlockSwitcher
  v0?: "ask" | "build"
  onV0?: (mode: "ask" | "build", code: string) => void
}

export function CodeBlock({
  children,
  filename,
  language,
  syntax,
  highlightedLinesNumbers = [],
  addedLinesNumbers = [],
  removedLinesNumbers = [],
  hideLineNumbers = false,
  switcher,
  tabs,
  v0,
  onV0,
  className,
  ...props
}: CodeBlockProps) {
  const [selectedLine, setSelectedLine] = useState<number | null>(null)
  const resolvedLanguage = language ?? syntax
  const lines = children.replace(/\n$/, "").split("\n")

  const highlighted = new Set(highlightedLinesNumbers)
  const added = new Set(addedLinesNumbers)
  const removed = new Set(removedLinesNumbers)

  return (
    <div
      data-slot="code-block"
      role="region"
      aria-label={props["aria-label"] ?? filename ?? resolvedLanguage ?? "Code block"}
      className={cn(
        "min-w-0 overflow-hidden rounded-(--ui-radius-card) border border-border bg-card text-foreground",
        className
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {filename ? (
            <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs text-foreground">
              <FileCodeIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{filename}</span>
            </span>
          ) : resolvedLanguage ? (
            <Badge variant="outline" size="sm" className="font-mono uppercase">
              {resolvedLanguage}
            </Badge>
          ) : null}
          {tabs ? (
            <Tabs
              value={tabs.value}
              onValueChange={(next) => {
                if (typeof next === "string" && next) tabs.onChange(next)
              }}
            >
              <TabsList>
                {tabs.options.map((opt) => (
                  <TabsTrigger key={opt.value} value={opt.value}>
                    {opt.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          ) : switcher ? (
            <Select
              value={switcher.value}
              onValueChange={(next) => {
                if (next) switcher.onChange(next)
              }}
            >
              <SelectTrigger aria-label="Language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {switcher.options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {v0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => onV0?.(v0, children)}
            >
              {v0 === "ask" ? "Ask in v0" : "Build in v0"}
            </Button>
          ) : null}
          <CopyButton textToCopy={children} label="Copy code" />
        </div>
      </div>
      <pre className="overflow-x-auto py-3 font-mono text-xs leading-5">
        <code className="block min-w-full">
          {lines.map((line, index) => {
            const lineNo = index + 1
            const isAdded = added.has(lineNo)
            const isRemoved = removed.has(lineNo)
            const isHighlighted = highlighted.has(lineNo) || selectedLine === lineNo

            return (
              <div
                key={lineNo}
                id={`L${lineNo}`}
                data-highlighted={isHighlighted ? "true" : undefined}
                data-diff={isAdded ? "added" : isRemoved ? "removed" : undefined}
                className={cn(
                  "flex min-w-full px-3",
                  isAdded && "bg-[color-mix(in_oklch,var(--success,var(--foreground))_12%,transparent)]",
                  isRemoved && "bg-destructive/10",
                  !isAdded && !isRemoved && isHighlighted && "bg-muted"
                )}
              >
                {!hideLineNumbers ? (
                  <a
                    href={`#L${lineNo}`}
                    aria-label={`Line ${lineNo}`}
                    aria-current={selectedLine === lineNo ? "true" : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      setSelectedLine((prev) => (prev === lineNo ? null : lineNo))
                    }}
                    className="mr-4 w-7 shrink-0 select-none text-right tabular-nums text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring"
                  >
                    {lineNo}
                  </a>
                ) : null}
                {isAdded || isRemoved ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mr-2 w-3 shrink-0 select-none",
                      isAdded ? "text-(--success,var(--foreground))" : "text-destructive"
                    )}
                  >
                    {isAdded ? "+" : "-"}
                  </span>
                ) : null}
                <span className="whitespace-pre">{line || " "}</span>
              </div>
            )
          })}
        </code>
      </pre>
    </div>
  )
}

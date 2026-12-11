"use client"

import { CheckIcon, CopyIcon } from "lucide-react"
import { type ComponentProps, type ReactNode, useState } from "react"

import { Button } from "../button"
import { cn } from "../cn"

export interface CodeProps extends ComponentProps<"div"> {
  children: ReactNode
  syntax?: string
  language?: string
  filename?: string
  showLineNumbers?: boolean
  copyable?: boolean
}

export function Code({
  children,
  syntax,
  language,
  filename,
  showLineNumbers = false,
  copyable = false,
  className,
  ...props
}: CodeProps) {
  const [copied, setCopied] = useState(false)
  const resolvedSyntax = syntax ?? language
  const text = typeof children === "string" ? children : null
  const lines = text !== null ? text.split("\n") : null

  async function handleCopy() {
    if (text === null) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div
      data-slot="code"
      data-syntax={resolvedSyntax}
      className={cn("min-w-0 overflow-hidden rounded-(--ui-radius-card) border border-border bg-muted/40 text-foreground", className)}
      {...props}
    >
      {filename || resolvedSyntax || copyable ? (
        <div className="flex min-w-0 items-center justify-between gap-2 border-b border-border px-3 py-1.5 text-xs text-muted-foreground">
          <span className="min-w-0 truncate font-mono">{filename ?? resolvedSyntax ?? "code"}</span>
          {copyable && text !== null ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={copied ? "Copied code" : "Copy code"}
              onClick={() => void handleCopy()}
            >
              {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
            </Button>
          ) : null}
        </div>
      ) : null}
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-5 text-foreground">
        <code data-syntax={resolvedSyntax}>
          {showLineNumbers && lines
            ? lines.map((line, idx) => (
                <span key={idx} className="flex gap-4">
                  <span aria-hidden="true" className="w-6 shrink-0 select-none text-right text-muted-foreground tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1 whitespace-pre">{line}</span>
                </span>
              ))
            : children}
        </code>
      </pre>
    </div>
  )
}

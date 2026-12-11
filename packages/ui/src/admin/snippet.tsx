"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  CheckIcon,
  CircleCheckIcon,
  CircleXIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Button } from "../button"
import { cn } from "../cn"
import { CopyButton } from "./copy-button"

export type SnippetType = "default" | "success" | "error" | "warning"

export type SnippetProps = {
  text: string | string[] | ReactNode
  copyText?: string
  prompt?: boolean
  dark?: boolean
  width?: string | number
  type?: SnippetType
  onCopy?: () => void
  copied?: boolean
  placeholder?: string
  className?: string
}

const typeClasses: Record<SnippetType, string> = {
  default: "border-border bg-card text-foreground",
  success:
    "border-(--success,var(--foreground))/40 bg-[color-mix(in_oklch,var(--success,var(--foreground))_10%,transparent)] text-foreground",
  error: "border-destructive/40 bg-destructive/10 text-foreground",
  warning:
    "border-(--warning,var(--foreground))/40 bg-[color-mix(in_oklch,var(--warning,var(--foreground))_10%,transparent)] text-foreground",
}

const typeStatus = {
  success: { Icon: CircleCheckIcon, word: "Success", tone: "text-(--success,var(--foreground))" },
  error: { Icon: CircleXIcon, word: "Error", tone: "text-destructive" },
  warning: { Icon: TriangleAlertIcon, word: "Warning", tone: "text-(--warning,var(--foreground))" },
}

export function Snippet({
  text,
  copyText,
  prompt = true,
  dark = false,
  width,
  type = "default",
  onCopy,
  copied: controlledCopied,
  placeholder,
  className,
}: SnippetProps) {
  const [innerCopied, setInnerCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isCopied = controlledCopied ?? innerCopied
  const status = type === "default" ? null : typeStatus[type]

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const isArray = Array.isArray(text)
  const isEmptyString = typeof text === "string" && text.length === 0
  const lines = isArray ? text : [text]
  const payload =
    copyText ??
    (isArray
      ? text.join("\n")
      : typeof text === "string"
        ? text
        : "")

  async function handleCopy() {
    if (isEmptyString && !copyText) return
    try {
      await navigator.clipboard?.writeText(payload)
    } catch {
      // Clipboard may be unavailable in non-secure environments.
    }
    if (controlledCopied === undefined) {
      setInnerCopied(true)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setInnerCopied(false), 2000)
    }
    onCopy?.()
  }

  return (
    <div
      data-slot="snippet"
      style={width !== undefined ? { width } : undefined}
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-(--ui-radius-card) border px-3 py-2",
        dark
          ? "border-foreground bg-foreground text-background"
          : typeClasses[type],
        className
      )}
    >
      {status ? (
        <>
          <status.Icon data-slot="snippet-status" aria-hidden="true" className={cn("size-4 shrink-0", !dark && status.tone)} />
          <span className="sr-only">{status.word}: </span>
        </>
      ) : null}
      <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-xs leading-relaxed">
        {isEmptyString && placeholder ? (
          <span className={dark ? "text-background/60" : "text-muted-foreground"}>
            {placeholder}
          </span>
        ) : (
          lines.map((line, idx) => (
            <code key={idx} className="block whitespace-pre">
              {prompt ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "select-none",
                    dark ? "text-background/60" : "text-muted-foreground"
                  )}
                >
                  ${" "}
                </span>
              ) : null}
              {line}
            </code>
          ))
        )}
      </pre>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={isEmptyString && !copyText}
        aria-label={isCopied ? "Copied" : "Copy"}
        className={cn(
          "shrink-0",
          dark && "text-background hover:bg-background/15 hover:text-background"
        )}
        onClick={() => void handleCopy()}
      >
        {isCopied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
      </Button>
    </div>
  )
}

export type SecretValueProps = {
  label?: string
  value: string
  defaultRevealed?: boolean
  className?: string
}

export function SecretValue({
  label = "Secret",
  value,
  defaultRevealed = false,
  className,
}: SecretValueProps) {
  const [revealed, setRevealed] = useState(defaultRevealed)

  return (
    <div
      data-slot="secret-value"
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-(--ui-radius-card) border border-border bg-card px-3 py-1.5",
        className
      )}
    >
      <div className="min-w-0 flex-1 overflow-x-auto font-mono text-xs whitespace-nowrap">
        {revealed ? (
          <span className="select-all text-foreground">{value}</span>
        ) : (
          <span aria-label={`${label} hidden`} className="select-none text-muted-foreground">
            ••••••••••••••••
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-pressed={revealed}
          aria-label={revealed ? `Hide ${label}` : `Reveal ${label}`}
          onClick={() => setRevealed((prev) => !prev)}
        >
          {revealed ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
        </Button>
        <CopyButton
          textToCopy={value}
          label={`Copy ${label}`}
        />
      </div>
    </div>
  )
}

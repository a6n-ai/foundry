"use client"

import { CheckIcon, CopyIcon } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"

import { Button } from "../button"
import { cn } from "../cn"

export function TextWithCopyButton({
  textToCopy,
  textLabel,
  successMessage = "Copied",
  ellipsis = false,
  children,
  className,
}: {
  textToCopy: string
  textLabel: string
  successMessage?: string
  ellipsis?: boolean
  children?: ReactNode
  className?: string
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")

  useEffect(() => {
    if (status === "idle") return
    const timer = setTimeout(() => setStatus("idle"), 2000)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(textToCopy)
      setStatus("copied")
    } catch {
      setStatus("failed")
    }
  }

  const Icon = status === "copied" ? CheckIcon : CopyIcon
  return (
    <span data-slot="text-with-copy-button" className={cn("inline-flex max-w-full min-w-0 items-center gap-1", className)}>
      <span className={cn("min-w-0", ellipsis ? "truncate" : "break-all")}>{children ?? textToCopy}</span>
      <Button type="button" variant="ghost" size="icon" aria-label={/^copy\b/i.test(textLabel) ? textLabel : `Copy ${textLabel}`} onClick={copy}>
        <Icon aria-hidden="true" />
      </Button>
      {/* A failure shows as text: the unchanged icon alone would say nothing. */}
      <span role="status" className={status === "failed" ? "shrink-0 text-xs text-destructive" : "sr-only"}>
        {status === "copied" ? successMessage : status === "failed" ? "Copy failed" : ""}
      </span>
    </span>
  )
}

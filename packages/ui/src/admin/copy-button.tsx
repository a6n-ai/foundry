"use client"

import { useEffect, useRef, useState, type ComponentProps } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { Button } from "../button"
import { cn } from "../cn"

export type CopyButtonProps = Omit<ComponentProps<typeof Button>, "children" | "onCopy"> & {
  textToCopy?: string
  text?: string
  label?: string
  onCopy?: () => void
  copiedDuration?: number
}

export function CopyButton({
  textToCopy,
  text,
  label = "Copy",
  onCopy,
  copiedDuration = 2000,
  variant = "ghost",
  size = "icon",
  className,
  onClick,
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const value = textToCopy ?? text ?? ""

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    onClick?.(event)
    try {
      await navigator.clipboard?.writeText(value)
    } catch {
      // Clipboard may be unavailable in non-secure contexts; still surface feedback for callback flow.
    }
    setCopied(true)
    onCopy?.()
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), copiedDuration)
  }

  return (
    <Button
      type="button"
      data-slot="copy-button"
      variant={variant}
      size={size}
      aria-label={copied ? "Copied" : label}
      className={cn(className)}
      onClick={(e) => void handleCopy(e)}
      {...props}
    >
      {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
    </Button>
  )
}

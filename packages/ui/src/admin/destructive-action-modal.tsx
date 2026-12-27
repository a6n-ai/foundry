"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { TriangleAlertIcon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../alert-dialog"
import { userErrorText } from "./error-text"
import { showError } from "../toast"
import { Button } from "../button"
import { DestructiveConfirmationInput } from "./destructive-confirmation-input"
import { Spinner } from "./spinner"

export type DestructiveActionModalProps = {
  open: boolean
  onCancel: () => void
  onConfirm: () => void | Promise<void>
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  verificationPhrase: string
  verificationLabel?: string
  irreversibleDescription?: ReactNode
  loading?: boolean
  error?: string | globalThis.Error | null
}

export function DestructiveActionModal({
  open,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  verificationPhrase,
  verificationLabel,
  irreversibleDescription,
  loading = false,
  error,
}: DestructiveActionModalProps) {
  const [typed, setTyped] = useState("")
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const matches = verificationPhrase !== "" && typed === verificationPhrase
  const busy = loading || pending

  useEffect(() => {
    if (open) return
    setTyped("")
    setFailure(null)
  }, [open])

  async function submitIfReady() {
    if (!matches || busy) return
    setPending(true)
    setFailure(null)
    try {
      await onConfirm()
    } catch (err) {
      const text = userErrorText(err)
      showError(text)
      setFailure(text)
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onCancel()
      }}
    >
      <AlertDialogContent initialFocus={() => inputRef.current}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        <DestructiveConfirmationInput
          ref={inputRef}
          value={typed}
          disabled={busy}
          verificationPhrase={verificationPhrase}
          verificationLabel={verificationLabel}
          error={error ?? failure}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              void submitIfReady()
            }
          }}
        />

        {irreversibleDescription !== undefined ? (
          <div className="-mx-4 flex items-center gap-2 border-y border-destructive/20 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
            <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">{irreversibleDescription}</span>
          </div>
        ) : null}

        <AlertDialogFooter>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!matches || busy}
            aria-busy={busy || undefined}
            onClick={() => void submitIfReady()}
          >
            {busy ? <Spinner size="sm" aria-hidden="true" /> : null}
            <span>{confirmLabel}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

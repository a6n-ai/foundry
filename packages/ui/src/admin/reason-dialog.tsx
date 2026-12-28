"use client"

import { useState } from "react"

import { Button } from "./button"
import { ResponsiveDialog } from "./responsive-dialog"
import { Textarea } from "./textarea"

/** Pick one reason, add an optional note: losing a lead, cancelling a plan. */
export function ReasonDialog<R extends string>({
  open,
  onOpenChange,
  title,
  confirmLabel,
  reasons,
  onSave,
  pending = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  confirmLabel: string
  reasons: { value: R; label: string }[]
  onSave: (reason: R, note?: string) => void
  pending?: boolean
}) {
  const [reason, setReason] = useState<R | "">("")
  const [note, setNote] = useState("")
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title={title}>
      <div className="grid gap-4">
        <div role="group" aria-label="Reason" className="flex flex-wrap gap-2">
          {reasons.map((r) => (
            <Button key={r.value} type="button" size="sm" variant={reason === r.value ? "default" : "outline"} aria-pressed={reason === r.value} onClick={() => setReason(r.value)}>
              {r.label}
            </Button>
          ))}
        </div>
        <Textarea aria-label="Note" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button type="button" variant="error" className="justify-self-end" disabled={pending || reason === ""} onClick={() => reason && onSave(reason, note.trim() || undefined)}>
          {confirmLabel}
        </Button>
      </div>
    </ResponsiveDialog>
  )
}

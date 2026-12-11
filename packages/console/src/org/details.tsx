"use client"

import { Button } from "@foundry/ui/button"
import { Input } from "@foundry/ui/input"
import { Label } from "@foundry/ui/label"
import { type FormEvent, useId, useState } from "react"
import { FormError } from "../form-error"
import { confirmAction } from "../run-action"
import { SettingsCard } from "../settings-card"
import type { ActionResult, Host } from "./types"

export type DetailField = { key: string; label: string; type?: "text" | "email" | "tel"; maxLength: number; required?: boolean }

export function DetailsScreen({
  fields,
  values,
  description,
  hint,
  title = "Business details",
  saveLabel = "Save",
  savedMessage = "Details saved",
  savedDescription,
  readOnlyHint = "Only owners and admins can change these details.",
  canEdit,
  onSave,
  errorText,
  onChanged,
}: Host & {
  fields: DetailField[]
  values: Record<string, string>
  description?: string
  hint?: string
  title?: string
  saveLabel?: string
  savedMessage?: string
  savedDescription?: (v: Record<string, string>) => string
  readOnlyHint?: string
  canEdit: boolean
  onSave: (v: Record<string, string>) => Promise<ActionResult>
}) {
  const formId = useId()
  const [draft, setDraft] = useState(values)
  // Take new saved values (the server tidies them). Compared by content: an app may pass a new object each render.
  const saved = JSON.stringify(values)
  const [seen, setSeen] = useState(saved)
  if (seen !== saved) {
    setSeen(saved)
    setDraft(values)
  }
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const dirty = fields.some((f) => (draft[f.key] ?? "").trim() !== (values[f.key] ?? ""))
  const ready = dirty && fields.every((f) => !f.required || (draft[f.key] ?? "").trim() !== "")

  async function submit(e: FormEvent) {
    e.preventDefault()
    // A one-field form submits on Enter even with no button.
    if (!canEdit || !ready) return
    setError(null)
    setPending(true)
    try {
      await confirmAction(() => onSave(draft), savedMessage, async () => onChanged(), errorText, savedDescription?.(draft))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="px-4 pb-8">
      <SettingsCard
        title={title}
        description={description}
        footer={canEdit ? (dirty ? "Unsaved changes" : hint) : readOnlyHint}
        action={
          canEdit ? (
            <Button type="submit" form={formId} variant="outline" disabled={pending || !ready}>
              {saveLabel}
            </Button>
          ) : undefined
        }
      >
        <form id={formId} onSubmit={submit} className="grid max-w-sm gap-4">
          {fields.map((f) => (
            <div key={f.key} className="grid gap-1.5">
              <Label htmlFor={`${formId}-${f.key}`}>{f.label}</Label>
              <Input
                id={`${formId}-${f.key}`}
                type={f.type ?? "text"}
                maxLength={f.maxLength}
                required={f.required}
                readOnly={!canEdit}
                value={draft[f.key] ?? ""}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              />
            </div>
          ))}
          <FormError error={error} />
        </form>
      </SettingsCard>
    </div>
  )
}

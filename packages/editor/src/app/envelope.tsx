import { Button } from "@foundry/ui/admin/button"
import { type ReactNode, useEffect, useId, useRef, useState } from "react"
import { takeShow } from "./bridge"
import type { EditorOptions, EmailValue, EnvelopeField, ShowTarget } from "../protocol"

/** Black or white, whichever reads better on the colour. */
const inkOn = (hex: string) => {
  const [r = 255, g = 255, b = 255] = (/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)?.slice(1) ?? []).map((part) => Number.parseInt(part, 16))
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? "#171717" : "#ffffff"
}

const isAddress = (text: string) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(text.trim())

type Props = {
  value: EmailValue
  options: EditorOptions
  readOnly: boolean
  update: (next: Partial<EmailValue>) => void
  /** The colour behind the rows, when it is the email's own page colour. */
  page?: string
  show?: ShowTarget | null
}

/** Who the email is from and how it looks in an inbox. Reply-To and Preview text stay folded away until they are wanted. */
export function Envelope({ value, options, readOnly, update, page, show }: Props) {
  const id = useId()
  const [opened, setOpened] = useState<Partial<Record<EnvelopeField, boolean>>>({ replyTo: Boolean(value.replyTo), previewText: value.previewText !== "" })
  const [focus, setFocus] = useState<{ field: EnvelopeField } | null>(null)
  const [checkReplyTo, setCheckReplyTo] = useState(true)
  const inputs = useRef<Partial<Record<EnvelopeField, HTMLInputElement | null>>>({})

  const open = (field: EnvelopeField) => {
    setOpened((now) => ({ ...now, [field]: true }))
    setFocus({ field })
  }
  useEffect(() => {
    if (show && "field" in show && takeShow(show)) open(show.field)
  }, [show])
  useEffect(() => {
    if (focus) inputs.current[focus.field]?.focus()
  }, [focus])

  const canReplyTo = Boolean(options.canSetReplyTo) && !readOnly
  const replyTo = value.replyTo ?? ""
  const showReplyTo = replyTo !== "" || (canReplyTo && opened.replyTo)
  const showPreview = value.previewText !== "" || (!readOnly && opened.previewText)
  const badReplyTo = checkReplyTo && replyTo.trim() !== "" && !isAddress(replyTo)

  const row = (field: EnvelopeField, label: string, text: string, extra: { placeholder?: string; type?: string; end?: ReactNode; error?: string } = {}) => (
    <>
      <div className="fe-envelope-row">
        <label className="fe-envelope-label" htmlFor={`${id}-${field}`}>{label}</label>
        <input
          id={`${id}-${field}`}
          ref={(node) => void (inputs.current[field] = node)}
          type={extra.type ?? "text"}
          value={text}
          readOnly={readOnly}
          placeholder={extra.placeholder}
          aria-invalid={extra.error ? true : undefined}
          aria-describedby={extra.error ? `${id}-${field}-error` : undefined}
          onFocus={field === "replyTo" ? () => setCheckReplyTo(false) : undefined}
          onBlur={field === "replyTo" ? () => setCheckReplyTo(true) : undefined}
          onChange={(event) => update({ [field]: event.target.value })}
        />
        {extra.end}
      </div>
      {extra.error && <p id={`${id}-${field}-error`} role="alert" className="fe-envelope-error">{extra.error}</p>}
    </>
  )
  const reveal = (field: EnvelopeField, label: string) => (
    <Button variant="tertiary" className="fe-envelope-reveal" onClick={() => open(field)}>{label}</Button>
  )

  return (
    <div className="fe-envelope" style={page ? { color: inkOn(page) } : undefined}>
      {(options.from || options.replyTo || canReplyTo) && (
        <div className="fe-envelope-row">
          <span className="fe-envelope-label">From</span>
          <span className="min-w-0 flex-1 truncate py-2">{options.from || "Not set"}</span>
          {options.replyTo && !showReplyTo && !canReplyTo && <span className="min-w-0 truncate py-2"><span className="fe-envelope-label">Reply-To</span> {options.replyTo}</span>}
          {canReplyTo && !showReplyTo && reveal("replyTo", "Reply-To")}
        </div>
      )}
      {showReplyTo &&
        row("replyTo", "Reply-To", replyTo, {
          type: "email",
          placeholder: options.replyTo || "Leave empty to use the sender's own setting",
          error: badReplyTo ? "Enter one email address, like hello@example.com" : undefined,
        })}
      {row("subject", "Subject", value.subject, { end: !readOnly && !showPreview && reveal("previewText", "Preview text") })}
      {showPreview && row("previewText", "Preview text", value.previewText, { placeholder: "Shown after the subject in the inbox" })}
    </div>
  )
}

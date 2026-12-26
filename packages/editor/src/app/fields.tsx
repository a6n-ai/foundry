import { Button } from "@foundry/ui/admin/button"
import { Input } from "@foundry/ui/admin/input"
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react"
import { type ReactNode, useEffect, useId, useState } from "react"

export function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b border-border p-4 last:border-b-0">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Row({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-center gap-2">
      <label htmlFor={id} className="text-sm text-muted-foreground">{label}</label>
      {children}
    </div>
  )
}

/** Keeps half-typed text local and hands over only values that are valid. */
function useDraft(value: string, valid: (text: string) => boolean, commit: (text: string) => void) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return {
    text,
    set: (next: string) => {
      setText(next)
      if (valid(next)) commit(next)
    },
    reset: () => setText(value),
  }
}

export function TextField({ label, value, onChange, placeholder, hint }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; hint?: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-muted-foreground">{label}</label>
      <Input id={id} value={value} placeholder={placeholder} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)} />
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const id = useId()
  const draft = useDraft(String(value), (text) => /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max, (text) => onChange(Number(text)))
  return (
    <Row label={label} id={id}>
      <Input id={id} inputMode="numeric" value={draft.text} onChange={(event) => draft.set(event.target.value)} onBlur={draft.reset} />
    </Row>
  )
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId()
  const draft = useDraft(value, (text) => /^#[0-9a-f]{6}$/i.test(text), onChange)
  return (
    <Row label={label} id={id}>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label}, colour picker`} className="size-8 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-0.5" value={value} onChange={(event) => onChange(event.target.value)} />
        <Input id={id} value={draft.text} spellCheck={false} onChange={(event) => draft.set(event.target.value)} onBlur={draft.reset} />
      </div>
    </Row>
  )
}

const ALIGNMENTS = [
  ["left", "Align left", AlignLeft],
  ["center", "Align centre", AlignCenter],
  ["right", "Align right", AlignRight],
] as const

export function AlignField({ value, onChange }: { value: string; onChange: (value: "left" | "center" | "right") => void }) {
  return (
    <div role="group" aria-label="Alignment" className="flex gap-1">
      {ALIGNMENTS.map(([key, label, Icon]) => (
        <Button key={key} svgOnly aria-label={label} aria-pressed={value === key} variant={value === key ? "secondary" : "tertiary"} onClick={() => onChange(key)}>
          <Icon className="size-4" />
        </Button>
      ))}
    </div>
  )
}

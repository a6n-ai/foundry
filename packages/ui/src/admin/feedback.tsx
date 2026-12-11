"use client"

import { FrownIcon, LaughIcon, MehIcon, SmileIcon } from "lucide-react"
import { type FormEvent, type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react"

import { Button } from "../button"
import { cn } from "../cn"
import { Popover, PopoverContent, PopoverTrigger } from "../popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../select"
import { Textarea } from "../textarea"
import { FormError } from "./form-error"

export type FeedbackEmotion = "amazing" | "good" | "poor" | "terrible"

export interface FeedbackPayload {
  emotion?: FeedbackEmotion
  message: string
  topic?: string
  label: string
  metadata?: Record<string, string | number | boolean>
}

export interface FeedbackProps {
  label?: string
  copy?: string
  type?: "default" | "inline"
  showTopics?: boolean
  topics?: string[]
  metadata?: Record<string, string | number | boolean>
  dryRun?: boolean
  prefix?: ReactNode
  suffix?: ReactNode
  onSubmit?: (payload: FeedbackPayload) => void | Promise<void>
  disabled?: boolean
  className?: string
}

const EMOTIONS: readonly { value: FeedbackEmotion; label: string; Icon: typeof SmileIcon }[] = [
  { value: "amazing", label: "Amazing", Icon: LaughIcon },
  { value: "good", label: "Good", Icon: SmileIcon },
  { value: "poor", label: "Poor", Icon: MehIcon },
  { value: "terrible", label: "Terrible", Icon: FrownIcon },
]

const DEFAULT_TOPICS = ["Bug", "Pricing", "Documentation", "Other"]

export function Feedback({
  label = "Feedback",
  copy = "Was this helpful?",
  type = "default",
  showTopics = false,
  topics = DEFAULT_TOPICS,
  metadata,
  dryRun = false,
  prefix,
  suffix,
  onSubmit,
  disabled = false,
  className,
}: FeedbackProps) {
  const [open, setOpen] = useState(false)
  const [emotion, setEmotion] = useState<FeedbackEmotion | undefined>()
  const [topic, setTopic] = useState<string>("")
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef<FeedbackEmotion | null>(null)
  const headingId = useId()
  const topicId = useId()
  const inputId = useId()

  function reset() {
    setEmotion(undefined)
    setTopic("")
    setMessage("")
    setError(null)
  }

  function pick(value: FeedbackEmotion) {
    // Inline mode moves the radios into the form on first pick, so focus follows after the render.
    pendingFocus.current = value
    setEmotion(value)
    if (type === "inline") setOpen(true)
  }

  function handleRadioKeyDown(e: KeyboardEvent, index: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
    if (!step) return
    e.preventDefault()
    pick(EMOTIONS[(index + step + EMOTIONS.length) % EMOTIONS.length].value)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting || (!message.trim() && !emotion)) return
    setSubmitting(true)
    setError(null)
    try {
      if (!dryRun) await onSubmit?.({
        emotion,
        message: message.trim(),
        topic: showTopics && topic ? topic : undefined,
        label,
        metadata,
      })
      reset()
      setOpen(false)
      if (type === "default") {
        // Return focus to the trigger so keyboard users stay oriented after the panel closes.
        requestAnimationFrame(() => triggerRef.current?.focus())
      }
    } catch {
      setError("Couldn’t send feedback. Try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const emotionRow = (
    <div role="radiogroup" aria-label="Rating" className="flex items-center gap-1">
      {EMOTIONS.map(({ value, label: emotionLabel, Icon }, index) => {
        const selected = emotion === value
        return (
          <Button
            key={value}
            ref={(el: HTMLElement | null) => {
              if (el && pendingFocus.current === value) {
                pendingFocus.current = null
                el.focus()
              }
            }}
            type="button"
            tabIndex={(emotion ? selected : index === 0) ? 0 : -1}
            onKeyDown={(e) => handleRadioKeyDown(e, index)}
            variant={selected ? "secondary" : "ghost"}
            size="icon"
            role="radio"
            aria-checked={selected}
            aria-label={emotionLabel}
            disabled={disabled}
            onClick={() => pick(value)}
          >
            <Icon aria-hidden="true" />
          </Button>
        )
      })}
    </div>
  )

  const formFields = (
    <form onSubmit={(e) => void handleSubmit(e)} className="grid min-w-0 gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span id={headingId} className="min-w-0 truncate text-xs font-medium text-muted-foreground">
          {copy}
        </span>
        {emotionRow}
      </div>

      {showTopics ? (
        <Select value={topic} onValueChange={setTopic} disabled={disabled}>
          <SelectTrigger id={topicId} aria-label="Topic" className="w-full">
            <SelectValue placeholder="Select a topic..." />
          </SelectTrigger>
          <SelectContent>
            {topics.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      <Textarea
        id={inputId}
        aria-label="Your feedback"
        placeholder="Your feedback..."
        value={message}
        disabled={disabled}
        rows={3}
        onChange={(e) => setMessage(e.target.value)}
      />

      <FormError error={error} />

      <div className="flex items-center justify-end gap-2">
        {type === "inline" ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              reset()
              setOpen(false)
            }}
          >
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={disabled || submitting || (!message.trim() && !emotion)}>
          Send
        </Button>
      </div>
    </form>
  )

  if (type === "inline") {
    return (
      <div
        data-slot="feedback"
        data-type="inline"
        className={cn("grid min-w-0 gap-3 rounded-(--ui-radius-card) border border-border bg-card p-3", className)}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            {prefix ? (
              <span className="shrink-0 text-muted-foreground [&_svg]:size-4" aria-hidden="true">
                {prefix}
              </span>
            ) : null}
            <span className="truncate font-medium">{open ? label : copy}</span>
            {suffix ? (
              <span className="shrink-0 text-muted-foreground [&_svg]:size-4" aria-hidden="true">
                {suffix}
              </span>
            ) : null}
          </div>
          {!open ? emotionRow : null}
        </div>
        {open ? formFields : null}
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            ref={triggerRef}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-expanded={open}
            className={cn("gap-1.5", className)}
          />
        }
      >
        {prefix ? (
          <span className="shrink-0 text-muted-foreground [&_svg]:size-4" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        <span>{label}</span>
        {suffix ? (
          <span className="shrink-0 text-muted-foreground [&_svg]:size-4" aria-hidden="true">
            {suffix}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent className="w-80">
        {formFields}
      </PopoverContent>
    </Popover>
  )
}

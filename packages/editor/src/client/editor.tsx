"use client"

import { type CSSProperties, useEffect, useRef, useState } from "react"
import { type EditorOptions, type EmailValue, type HostMessage, post, readFrameMessage, type ShowTarget } from "../protocol"

export type { EmailValue, ShowTarget } from "../protocol"

export const EDITOR_SRC = "/_editor/v1/"
const LOAD_TIMEOUT_MS = 10_000

export type EditorProps = EditorOptions & {
  value: EmailValue
  onChange: (value: EmailValue) => void
  onUploadImage: (file: File) => Promise<{ url: string }>
  /** Runs before a switch between visual and code. Save a version here; a rejection cancels the switch. */
  onBeforeConvert: () => Promise<void>
  /** Gives the content of one of `templates`. */
  onLoadTemplate?: (id: string) => Promise<EmailValue>
  /** Brings a block or field into view. Pass a new object each time, also for the same place. */
  show?: ShowTarget | null
  className?: string
  style?: CSSProperties
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

/** The shared editor. It runs in a frame served by the editor Worker, so the app bundles none of it. */
export function Editor(props: EditorProps) {
  const { value, surface, variables, theme, from, replyTo, canSetReplyTo, readOnly, templates, show, className, style } = props
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "failed">("idle")
  const [attempt, setAttempt] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const latest = useRef(props)
  // What the frame holds now, so its own change is not sent back and the cursor stays put.
  const held = useRef<EmailValue | null>(null)
  // Changes the app has not rendered yet. It may render behind fast typing, and an old change sent back would undo newer text.
  const unseen = useRef<EmailValue[]>([])
  const options: EditorOptions = { surface, variables, theme, from, replyTo, canSetReplyTo, readOnly, templates }
  const optionsKey = JSON.stringify(options)

  const send = (message: HostMessage) => {
    const target = frame.current?.contentWindow
    if (target) post(target, window.location.origin, message)
  }

  useEffect(() => {
    latest.current = props
  })

  // The frame is added after mount: in server-rendered HTML it could announce itself before anyone listens.
  useEffect(() => {
    setStatus("loading")
    const timer = setTimeout(() => setStatus((now) => (now === "loading" ? "failed" : now)), LOAD_TIMEOUT_MS)

    const answer = async (id: string, work: () => Promise<unknown>) => {
      try {
        send({ type: "reply", id, ok: true, result: await work() })
      } catch (error) {
        send({ type: "reply", id, ok: false, error: error instanceof Error ? error.message : "Something went wrong" })
      }
    }
    const listen = (event: MessageEvent) => {
      const message = readFrameMessage(event, frame.current?.contentWindow ?? null, window.location.origin)
      if (!message) return
      const now = latest.current
      if (message.type === "ready") {
        clearTimeout(timer)
        held.current = now.value
        unseen.current = []
        const { surface, variables, theme, from, replyTo, canSetReplyTo, readOnly, templates } = now
        send({ type: "init", value: now.value, options: { surface, variables, theme, from, replyTo, canSetReplyTo, readOnly, templates } })
        setStatus("ready")
      } else if (message.type === "change") {
        if (now.readOnly) return
        held.current = message.value
        unseen.current = [...unseen.current.slice(-99), message.value]
        now.onChange(message.value)
      } else if (message.method === "uploadImage") {
        void answer(message.id, () => now.onUploadImage(message.file))
      } else if (message.method === "loadTemplate") {
        void answer(message.id, async () => {
          if (!now.onLoadTemplate) throw new Error("Templates are not available here")
          return now.onLoadTemplate(message.template)
        })
      } else {
        void answer(message.id, () => now.onBeforeConvert())
      }
    }
    window.addEventListener("message", listen)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("message", listen)
    }
  }, [attempt])

  useEffect(() => {
    if (status !== "ready") return
    const echo = unseen.current.map((change) => same(change, value)).lastIndexOf(true)
    if (echo >= 0) {
      unseen.current = unseen.current.slice(echo + 1)
      return
    }
    if (same(value, held.current)) return
    held.current = value
    unseen.current = []
    send({ type: "value", value })
  }, [status, value])

  useEffect(() => {
    if (status === "ready") send({ type: "options", options: JSON.parse(optionsKey) as EditorOptions })
  }, [status, optionsKey])

  useEffect(() => {
    if (status !== "ready" || !show) return
    frame.current?.focus()
    send({ type: "show", target: show })
  }, [status, show])

  const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" }
  const notice: CSSProperties = { ...fill, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }

  return (
    <div className={className} style={{ position: "relative", height: "100%", minHeight: 480, ...style }}>
      {(status === "loading" || status === "ready") && (
        <iframe key={attempt} ref={frame} src={EDITOR_SRC} title="Email editor" style={{ ...fill, border: 0, visibility: status === "ready" ? "visible" : "hidden" }} />
      )}
      {status === "loading" && (
        <div role="status" style={notice}>
          Loading editor…
        </div>
      )}
      {status === "failed" && (
        <div role="alert" style={notice}>
          <p style={{ margin: 0 }}>Editing is unavailable right now. Your saved content is safe.</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            Retry
          </button>
        </div>
      )}
    </div>
  )
}

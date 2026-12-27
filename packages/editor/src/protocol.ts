// Messages between an app's page and the editor frame. Within /v1/ this only grows: never change or remove a field.
// Host apps load this file, so it must not import a library.
import type { EditorContent, Surface } from "./content"
import type { Theme } from "./theme"
import type { Variable } from "./variables"

export type EmailValue = {
  subject: string
  previewText: string
  /** Where replies go. Missing or empty: the sender's own setting. */
  replyTo?: string
  content: EditorContent
}

export type EnvelopeField = "subject" | "previewText" | "replyTo"
/** A place in the email to bring into view. `line` counts from 1 in an email written as HTML. */
export type ShowTarget = { blockId: string } | { field: EnvelopeField } | { line: number }

/** An email of the app's own that a new one can start from. */
export type TemplateChoice = { id: string; name: string; subject?: string }

export type EditorOptions = {
  /** "page" is a web page of the app: no subject line, no HTML, and one block that cannot be removed. */
  surface: Surface
  variables: Variable[]
  /** The app's current theme, offered when the email's own copy differs. */
  theme?: Theme
  from?: string
  /** The sender's own Reply-To, used when the email sets none. */
  replyTo?: string
  /** The app keeps `value.replyTo`, so the editor may offer the field. */
  canSetReplyTo?: boolean
  readOnly?: boolean
  /** Offered while the email is empty. */
  templates?: TemplateChoice[]
}

export type HostMessage =
  | { type: "init"; value: EmailValue; options: EditorOptions }
  | { type: "value"; value: EmailValue }
  | { type: "options"; options: EditorOptions }
  | { type: "show"; target: ShowTarget }
  | { type: "reply"; id: string; ok: true; result?: unknown }
  | { type: "reply"; id: string; ok: false; error: string }

export type FrameMessage =
  | { type: "ready" }
  | { type: "change"; value: EmailValue }
  | { type: "request"; id: string; method: "uploadImage"; file: File }
  | { type: "request"; id: string; method: "beforeConvert" }
  | { type: "request"; id: string; method: "loadTemplate"; template: string }

const CHANNEL = "foundry-editor/1"

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null

export function isEmailValue(value: unknown): value is EmailValue {
  return (
    isObject(value) &&
    typeof value.subject === "string" &&
    typeof value.previewText === "string" &&
    (value.replyTo === undefined || typeof value.replyTo === "string") &&
    isObject(value.content) &&
    typeof value.content.v === "number" &&
    (value.content.mode === "visual" ? Array.isArray(value.content.blocks) : value.content.mode === "code" && typeof value.content.source === "string")
  )
}

const FIELDS: readonly unknown[] = ["subject", "previewText", "replyTo"] satisfies EnvelopeField[]

function readTarget(target: unknown): ShowTarget | null {
  if (!isObject(target)) return null
  if (typeof target.blockId === "string") return { blockId: target.blockId }
  if (Number.isInteger(target.line) && Number(target.line) > 0) return { line: Number(target.line) }
  return FIELDS.includes(target.field) ? { field: target.field as EnvelopeField } : null
}

const unwrap = (event: MessageEvent, from: MessageEventSource | null, origin: string): Record<string, unknown> | null =>
  from && event.source === from && event.origin === origin && isObject(event.data) && event.data.channel === CHANNEL && isObject(event.data.message)
    ? event.data.message
    : null

/** The frame's message, or null when it came from elsewhere or is malformed. */
export function readFrameMessage(event: MessageEvent, frame: MessageEventSource | null, origin: string): FrameMessage | null {
  const m = unwrap(event, frame, origin)
  if (!m) return null
  if (m.type === "ready") return { type: "ready" }
  if (m.type === "change" && isEmailValue(m.value)) return { type: "change", value: m.value }
  if (m.type === "request" && typeof m.id === "string") {
    if (m.method === "beforeConvert") return { type: "request", id: m.id, method: "beforeConvert" }
    if (m.method === "loadTemplate" && typeof m.template === "string") return { type: "request", id: m.id, method: "loadTemplate", template: m.template }
    if (m.method === "uploadImage" && m.file instanceof File) return { type: "request", id: m.id, method: "uploadImage", file: m.file }
  }
  return null
}

/** The host's message, or null when it came from elsewhere or is malformed. */
export function readHostMessage(event: MessageEvent, host: MessageEventSource | null, origin: string): HostMessage | null {
  const m = unwrap(event, host, origin)
  if (!m) return null
  const options = isObject(m.options) && Array.isArray(m.options.variables) ? (m.options as EditorOptions) : null
  if (m.type === "init" && options && isEmailValue(m.value)) return { type: "init", value: m.value, options }
  if (m.type === "value" && isEmailValue(m.value)) return { type: "value", value: m.value }
  if (m.type === "options" && options) return { type: "options", options }
  if (m.type === "show") {
    const target = readTarget(m.target)
    return target && { type: "show", target }
  }
  if (m.type === "reply" && typeof m.id === "string") {
    return m.ok === true ? { type: "reply", id: m.id, ok: true, result: m.result } : { type: "reply", id: m.id, ok: false, error: String(m.error ?? "") }
  }
  return null
}

export function post(target: Window, origin: string, message: HostMessage | FrameMessage): void {
  target.postMessage({ channel: CHANNEL, message }, origin)
}

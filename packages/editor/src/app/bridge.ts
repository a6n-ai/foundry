import { useCallback, useEffect, useRef, useState } from "react"
import { type EditorOptions, type EmailValue, isEmailValue, post, readHostMessage, type ShowTarget } from "../protocol"

export type Bridge = {
  /** What the host last gave us. `epoch` changes when the host replaces the content. */
  incoming: { value: EmailValue; epoch: number } | null
  options: EditorOptions | null
  /** The place the host last asked to see. */
  show: ShowTarget | null
  change: (value: EmailValue) => void
  uploadImage: (file: File) => Promise<string>
  beforeConvert: () => Promise<void>
  loadTemplate: (id: string) => Promise<EmailValue>
}

const seen = new WeakSet<ShowTarget>()
/** True once per request, so a tab opened later does not jump to it again. */
export const takeShow = (target: ShowTarget) => !seen.has(target) && Boolean(seen.add(target))

type Pending = { resolve: (result: unknown) => void; reject: (error: Error) => void }

export function useBridge(): Bridge {
  const [incoming, setIncoming] = useState<Bridge["incoming"]>(null)
  const [options, setOptions] = useState<EditorOptions | null>(null)
  const [show, setShow] = useState<ShowTarget | null>(null)
  const pending = useRef(new Map<string, Pending>())

  useEffect(() => {
    const origin = window.location.origin
    const receive = (event: MessageEvent) => {
      const message = readHostMessage(event, window.parent, origin)
      if (!message) return
      if (message.type === "init") setOptions(message.options)
      if (message.type === "options") return setOptions(message.options)
      if (message.type === "show") return setShow(message.target)
      if (message.type === "init" || message.type === "value") {
        return setIncoming((last) => ({ value: message.value, epoch: (last?.epoch ?? 0) + 1 }))
      }
      const waiting = pending.current.get(message.id)
      pending.current.delete(message.id)
      if (message.ok) waiting?.resolve(message.result)
      else waiting?.reject(new Error(message.error))
    }
    window.addEventListener("message", receive)
    post(window.parent, origin, { type: "ready" })
    return () => window.removeEventListener("message", receive)
  }, [])

  const request = useCallback(
    (body: { method: "uploadImage"; file: File } | { method: "beforeConvert" } | { method: "loadTemplate"; template: string }) =>
      new Promise<unknown>((resolve, reject) => {
        const id = crypto.randomUUID()
        pending.current.set(id, { resolve, reject })
        post(window.parent, window.location.origin, { type: "request", id, ...body })
      }),
    [],
  )
  const change = useCallback((value: EmailValue) => post(window.parent, window.location.origin, { type: "change", value }), [])
  const uploadImage = useCallback(
    async (file: File) => {
      const result = (await request({ method: "uploadImage", file })) as { url?: unknown } | undefined
      if (typeof result?.url !== "string") throw new Error("The image was not uploaded")
      return result.url
    },
    [request],
  )
  const beforeConvert = useCallback(async () => void (await request({ method: "beforeConvert" })), [request])
  const loadTemplate = useCallback(
    async (template: string) => {
      const result = await request({ method: "loadTemplate", template })
      if (!isEmailValue(result)) throw new Error("This template could not be opened")
      return result
    },
    [request],
  )
  return { incoming, options, show, change, uploadImage, beforeConvert, loadTemplate }
}

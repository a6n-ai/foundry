import type { PartialBlock } from "@blocknote/core"
import { withCollaboration } from "@blocknote/core/yjs"
import { useCreateBlockNote } from "@blocknote/react"
import { BlockNoteView } from "@blocknote/shadcn"
import "@blocknote/shadcn/style.css"
import { useEffect, useRef, useState } from "react"
import YProvider from "y-partyserver/provider"
import { removeAwarenessStates, type Awareness } from "y-protocols/awareness"
import * as Y from "yjs"
import { FRAGMENT, FULL_CODE, FULL_STATUS } from "../limits"

export type CollabStatus = "connecting" | "connected" | "disconnected" | "full"
/** The socket-free path's state, used whenever the socket is not connected. */
export type CollabSave = "loading" | "saved" | "saving" | "unsaved" | "full"

export type CollabEditorProps = {
  /** Host with port, e.g. `location.host`. */
  url: string
  docId: string
  /** Called on every (re)connect. `null` means access is gone: the editor stops retrying. */
  getToken: () => Promise<string | null>
  user: { name: string; color: string }
  readOnly: boolean
  template?: PartialBlock[]
  theme: "light" | "dark"
  onDenied?: () => void
  onStatus?: (status: CollabStatus) => void
  /** The live connection, for presence UI outside the editor. */
  onProvider?: (provider: { awareness: Awareness } | null) => void
  /** `false` never opens the socket: the doc loads and saves over plain HTTP. Default `true`. */
  live?: boolean
  onSave?: (state: CollabSave) => void
}

type Session = { doc: Y.Doc; provider: YProvider; http: HttpSync; denied: () => boolean }

const HTTP = Symbol("collab-http")
const PUSH_DELAY = 1000
const RETRY_DELAY = 5000
const PULL_EVERY = 20_000
const TOKEN_REUSE = 60_000

type HttpSync = { push: () => void; pull: () => Promise<void>; stop: () => void }

/**
 * Load and save over plain HTTP, for networks that block sockets (some corporate proxies) or when the
 * person turns live off. Yjs updates merge, so sending one twice, or alongside the socket, is harmless.
 */
function httpSync(opts: {
  base: string
  doc: Y.Doc
  token: () => Promise<string | null>
  connected: () => boolean
  onLoaded: () => void
  report: (state: CollabSave) => void
}): HttpSync {
  const { base, doc } = opts
  // what the room is known to hold; edits after it are sent
  let known: Uint8Array | null = null
  let dirty = false
  let busy = false
  let again = false
  let stopped = false
  let full = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let cached: { value: string; at: number } | null = null

  async function call(method: "GET" | "POST", body?: Uint8Array, keepalive = false): Promise<Response | null> {
    if (!cached || Date.now() - cached.at > TOKEN_REUSE) {
      const value = await opts.token()
      if (value === null) return null
      cached = { value, at: Date.now() }
    }
    const res = await fetch(`${base}?token=${encodeURIComponent(cached.value)}`, {
      method,
      body: body as Uint8Array<ArrayBuffer> | undefined,
      keepalive,
      headers: body ? { "content-type": "application/octet-stream" } : undefined,
    })
    // an expired or revoked room token: ask for a fresh one next time
    if (res.status === 401 || res.status === 403) cached = null
    return res
  }

  function absorb(res: Response, buf: ArrayBuffer) {
    if (!res.ok) return
    Y.applyUpdate(doc, new Uint8Array(buf), HTTP)
  }

  async function pull() {
    try {
      const res = await call("GET")
      if (!res || stopped) return
      const buf = await res.arrayBuffer()
      if (stopped) return
      absorb(res, buf)
      if (!res.ok) return opts.report("unsaved")
      if (!dirty) known = Y.encodeStateVector(doc)
      if (known === null) known = Y.encodeStateVector(doc)
      opts.onLoaded()
      if (!dirty) opts.report("saved")
    } catch (err) {
      console.warn("collab load failed", err)
      if (!stopped) opts.report("unsaved")
    }
  }

  async function send() {
    if (busy) return void (again = true)
    if (stopped || full || known === null || opts.connected()) return
    busy = true
    dirty = false
    const sentAt = Y.encodeStateVector(doc)
    opts.report("saving")
    try {
      const res = await call("POST", Y.encodeStateAsUpdate(doc, known))
      if (!res || stopped) return
      if (res.status === FULL_STATUS) {
        full = true
        return opts.report("full")
      }
      const buf = await res.arrayBuffer()
      absorb(res, buf)
      if (!res.ok) throw new Error(`save refused with ${res.status}`)
      // edits typed while this was in flight are past sentAt and go next time
      known = dirty ? sentAt : Y.encodeStateVector(doc)
      if (!dirty) opts.report("saved")
    } catch (err) {
      console.warn("collab save failed", err)
      dirty = true
      opts.report("unsaved")
      timer = setTimeout(push, RETRY_DELAY)
    } finally {
      busy = false
      if (again) {
        again = false
        push()
      }
    }
  }

  function push() {
    clearTimeout(timer)
    if (!stopped && !full) timer = setTimeout(() => void send(), PUSH_DELAY)
  }

  const onUpdate = (_update: Uint8Array, origin: unknown) => {
    // the room's own updates (socket or HTTP) are already there
    if (origin === HTTP || origin instanceof YProvider) return
    dirty = true
    if (!opts.connected()) {
      opts.report("unsaved")
      push()
    }
  }
  doc.on("update", onUpdate)

  // closing the tab must not drop the last second of typing
  const flush = () => {
    if (!dirty || known === null || opts.connected() || full) return
    void call("POST", Y.encodeStateAsUpdate(doc, known), true).catch(() => {})
  }
  window.addEventListener("pagehide", flush)

  // without a socket nobody tells us about others' edits
  const poll = setInterval(() => {
    if (!opts.connected() && !dirty && document.visibilityState === "visible") void pull()
  }, PULL_EVERY)

  return {
    push,
    pull,
    stop() {
      stopped = true
      clearTimeout(timer)
      clearInterval(poll)
      doc.off("update", onUpdate)
      window.removeEventListener("pagehide", flush)
    },
  }
}

function roomMessage(raw: string): { type?: string; clients?: number[] } | null {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function CollabEditor(props: CollabEditorProps) {
  const latest = useRef(props)
  latest.current = props
  const [session, setSession] = useState<Session | null>(null)
  const [full, setFull] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const { url, docId } = props
  const live = props.live ?? true

  useEffect(() => {
    const doc = new Y.Doc()
    let alive = true
    let denied = false
    const provider: YProvider = new YProvider(url, docId, doc, {
      connect: false,
      prefix: `/collab/${docId}`,
      params: async () => {
        let token: string | null
        try {
          token = await latest.current.getToken()
        } catch (err) {
          // offline or a failed request: connect with no token, get refused, and back off
          console.warn("collab token request failed", err)
          return { token: "" }
        }
        if (token === null && alive && !denied) {
          denied = true
          provider.shouldConnect = false
          latest.current.onDenied?.()
        }
        return { token: token ?? "" }
      },
    })
    // the provider says "disconnected" only after a socket that opened, and "connecting" again on every retry
    let dropped = false
    provider.on("status", ({ status }: { status: CollabStatus }) => {
      if (status === "connected") dropped = false
      if (status === "connecting" && dropped) return
      latest.current.onStatus?.(status)
    })
    provider.on("connection-close", (event: { code?: number } | null) => {
      // a refused token or an unmount closes the socket on purpose
      if (!alive || denied) return
      dropped = true
      if (event?.code !== 1009 && event?.code !== FULL_CODE) return latest.current.onStatus?.("disconnected")
      // the room refused a change as too large: reconnecting would only send it again
      provider.shouldConnect = false
      setFull(true)
      latest.current.onStatus?.("full")
    })
    provider.on("custom-message", (raw: string) => {
      const message = roomMessage(raw)
      // the room forgets presence when it sleeps and the provider sends no heartbeat: a change makes it send ours again
      if (message?.type === "who") provider.awareness.setLocalStateField("seen", Date.now())
      if (message?.type === "left") removeAwarenessStates(provider.awareness, message.clients ?? [], "room")
    })
    const http = httpSync({
      base: `${window.location.protocol}//${url}/collab/${docId}`,
      doc,
      token: async () => {
        const token = await latest.current.getToken()
        if (token === null && alive && !denied) {
          denied = true
          provider.shouldConnect = false
          latest.current.onDenied?.()
        }
        return token
      },
      connected: () => provider.wsconnected,
      onLoaded: () => alive && setLoaded(true),
      report: (state) => {
        if (!alive) return
        if (state === "full") setFull(true)
        latest.current.onSave?.(state)
      },
    })
    // a socket that drops leaves edits it may not have sent
    provider.on("status", ({ status }: { status: CollabStatus }) => {
      if (status !== "connected") http.push()
    })
    latest.current.onSave?.("loading")
    // the saved copy shows at once, even when the socket never opens
    void http.pull()
    setSession({ doc, provider, http, denied: () => denied })
    latest.current.onProvider?.(provider)
    return () => {
      alive = false
      http.stop()
      latest.current.onProvider?.(null)
      provider.destroy()
      doc.destroy()
      setSession(null)
      setFull(false)
      setLoaded(false)
    }
  }, [url, docId])

  useEffect(() => {
    if (!session) return
    const { provider, http } = session
    if (!live) {
      provider.disconnect()
      latest.current.onStatus?.("disconnected")
      // whatever the socket had not sent goes over HTTP, then others' edits come back
      http.push()
      void http.pull()
      return
    }
    let cancelled = false
    // connect() turns reconnecting back on, so a refusal or an unmount during the token request is applied after it
    void provider.connect().then(() => {
      if (cancelled || session.denied()) provider.disconnect()
    })
    return () => {
      cancelled = true
    }
  }, [session, live])

  if (!session) return null
  return <Editor key={session.doc.clientID} {...session} {...props} readOnly={props.readOnly} full={full} loaded={loaded} />
}

function Editor({
  doc,
  provider,
  user,
  readOnly,
  full,
  loaded,
  template,
  theme,
}: Session & CollabEditorProps & { full: boolean; loaded: boolean }) {
  const editor = useCreateBlockNote(
    withCollaboration({
      collaboration: { fragment: doc.getXmlFragment(FRAGMENT), user, provider, showCursorLabels: "activity" },
    }),
    [doc],
  )
  const seed = useRef({ template, readOnly })
  seed.current = { template, readOnly }

  useEffect(() => {
    const onSynced = (synced: boolean) => {
      const { template, readOnly } = seed.current
      if (synced && template && !readOnly && editor.isEmpty) editor.replaceBlocks(editor.document, template)
    }
    provider.on("synced", onSynced)
    if (provider.synced || loaded) onSynced(true)
    return () => provider.off("synced", onSynced)
  }, [editor, provider, loaded])

  return <BlockNoteView editor={editor} editable={!readOnly && !full} theme={theme} />
}

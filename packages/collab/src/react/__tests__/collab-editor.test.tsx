// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest"
import { applyAwarenessUpdate, Awareness, encodeAwarenessUpdate } from "y-protocols/awareness"
import * as Y from "yjs"
import { CollabEditor, type CollabEditorProps } from "../collab-editor"
import { meetingTemplate } from "../template"
import { stubLayout } from "./stub-layout"

const providers = vi.hoisted(() => [] as any[])

vi.mock("y-partyserver/provider", async () => {
  const { Awareness } = await import("y-protocols/awareness")
  return {
    default: class {
      awareness: InstanceType<typeof Awareness>
      shouldConnect = false
      synced = false
      wsconnected = false
      private listeners = new Map<string, Set<(...args: any[]) => void>>()
      constructor(
        _host: string,
        _room: string,
        doc: any,
        readonly options: any,
      ) {
        this.awareness = new Awareness(doc)
        providers.push(this)
        if (options.connect !== false) void this.connect()
      }
      // same order as the real provider: params first, then it turns reconnecting on
      async connect() {
        await this.options.params()
        this.shouldConnect = true
      }
      disconnect() {
        this.shouldConnect = false
      }
      destroy() {
        this.disconnect()
        this.awareness.destroy()
      }
      on(name: string, fn: (...args: any[]) => void) {
        this.listeners.set(name, (this.listeners.get(name) ?? new Set()).add(fn))
      }
      off(name: string, fn: (...args: any[]) => void) {
        this.listeners.get(name)?.delete(fn)
      }
      emit(name: string, args: any[]) {
        if (name === "synced") this.synced = args[0]
        for (const fn of this.listeners.get(name) ?? []) fn(...args)
      }
    },
  }
})

// the room's HTTP side: GET returns `room`, POST merges into it
let room: Y.Doc
const calls: { method: string; url: string }[] = []
beforeAll(stubLayout)
beforeEach(() => {
  providers.splice(0)
  calls.splice(0)
  room = new Y.Doc()
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET"
    calls.push({ method, url })
    if (method === "POST") Y.applyUpdate(room, init.body as Uint8Array)
    return new Response(Y.encodeStateAsUpdate(room) as Uint8Array<ArrayBuffer>)
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const template = meetingTemplate({ title: "Meeting with Ana", attendees: ["Ana"] })

function mount(props: Partial<CollabEditorProps> = {}) {
  return render(
    <CollabEditor
      url="localhost:3003"
      docId="cdc_1"
      getToken={async () => "token"}
      user={{ name: "A", color: "#60a5fa" }}
      readOnly={false}
      template={template}
      theme="light"
      {...props}
    />,
  )
}

const blocks = (root: HTMLElement) => root.querySelectorAll('[data-node-type="blockContainer"]')

test("seeds only when synced and empty", async () => {
  // no HTTP load, so only the socket's sync can seed
  vi.stubGlobal("fetch", () => new Promise(() => {}))
  const { container } = mount()
  await waitFor(() => expect(container.querySelector('[contenteditable="true"]')).not.toBeNull())
  expect(container.textContent).not.toContain("Meeting with Ana")
  act(() => providers[0].emit("synced", [true]))
  await waitFor(() => expect(blocks(container)[0]?.textContent).toBe("Meeting with Ana"))
  const count = blocks(container).length
  act(() => providers[0].emit("synced", [true]))
  expect(blocks(container)).toHaveLength(count)
})

test("does not seed when readOnly", async () => {
  const { container } = mount({ readOnly: true })
  await waitFor(() => expect(container.querySelector(".bn-editor")).not.toBeNull())
  act(() => providers[0].emit("synced", [true]))
  expect(container.textContent).not.toContain("Meeting with Ana")
  expect(container.querySelector('[contenteditable="true"]')).toBeNull()
})

test("null token calls onDenied and stops reconnecting", async () => {
  const onDenied = vi.fn()
  mount({ getToken: async () => null, onDenied })
  await waitFor(() => expect(onDenied).toHaveBeenCalledTimes(1))
  await waitFor(() => expect(providers[0].shouldConnect).toBe(false))
})

test("re-announces own presence when the room asks", async () => {
  mount()
  await waitFor(() => expect(providers[0]).toBeDefined())
  const { awareness } = providers[0]
  awareness.setLocalState({ user: { name: "A" } })
  const changed = vi.fn()
  awareness.on("change", changed)
  act(() => providers[0].emit("custom-message", ['{"type":"who"}']))
  expect(changed.mock.calls[0]![0].updated).toEqual([awareness.clientID])
})

test("drops the presence of people the room reports as gone", async () => {
  mount()
  await waitFor(() => expect(providers[0]).toBeDefined())
  const { awareness } = providers[0]
  const other = new Awareness(new Y.Doc())
  other.setLocalState({ user: { name: "Ana" } })
  applyAwarenessUpdate(awareness, encodeAwarenessUpdate(other, [other.clientID]), "test")
  expect(awareness.getStates().has(other.clientID)).toBe(true)
  act(() => providers[0].emit("custom-message", [JSON.stringify({ type: "left", clients: [other.clientID] })]))
  expect(awareness.getStates().has(other.clientID)).toBe(false)
  act(() => providers[0].emit("custom-message", ["not json"]))
  other.destroy()
})

test.each([1009, 4413])("a change the room refuses (%i) stops retrying and locks the editor", async (code) => {
  const onStatus = vi.fn()
  const { container } = mount({ onStatus })
  await waitFor(() => expect(providers[0].shouldConnect).toBe(true))
  act(() => providers[0].emit("connection-close", [{ code }]))
  expect(providers[0].shouldConnect).toBe(false)
  expect(onStatus).toHaveBeenLastCalledWith("full")
  await waitFor(() => expect(container.querySelector('[contenteditable="false"].bn-editor')).not.toBeNull())
})

test("an ordinary disconnect keeps retrying", async () => {
  mount()
  await waitFor(() => expect(providers[0].shouldConnect).toBe(true))
  act(() => providers[0].emit("connection-close", [{ code: 1006 }]))
  expect(providers[0].shouldConnect).toBe(true)
})

const status = (value: string) => act(() => providers[0].emit("status", [{ status: value }]))

test("a socket that never opens is reported as disconnected until one opens", async () => {
  const onStatus = vi.fn()
  mount({ onStatus })
  await waitFor(() => expect(providers[0].shouldConnect).toBe(true))
  status("connecting")
  expect(onStatus).toHaveBeenLastCalledWith("connecting")
  act(() => providers[0].emit("connection-close", [{ code: 1006 }]))
  expect(onStatus).toHaveBeenLastCalledWith("disconnected")
  status("connecting")
  expect(onStatus).toHaveBeenLastCalledWith("disconnected")
  status("connected")
  expect(onStatus).toHaveBeenLastCalledWith("connected")
})

test("a refused token is not reported as a connection failure", async () => {
  const onStatus = vi.fn()
  const onDenied = vi.fn()
  mount({ getToken: async () => null, onDenied, onStatus })
  await waitFor(() => expect(onDenied).toHaveBeenCalled())
  act(() => providers[0].emit("connection-close", [{ code: 1006 }]))
  expect(onStatus).not.toHaveBeenCalled()
})

const paragraph = (doc: Y.Doc, words: string) => {
  const p = new Y.XmlElement("paragraph")
  p.insert(0, [new Y.XmlText(words)])
  const block = new Y.XmlElement("blockContainer")
  block.insert(0, [p])
  const fragment = doc.getXmlFragment("document-store")
  fragment.insert(fragment.length, [block])
}

test("seeds an empty doc once the HTTP load returns", async () => {
  const { container } = mount({ live: false })
  await waitFor(() => expect(blocks(container)[0]?.textContent).toBe("Meeting with Ana"))
})

test("shows the saved doc over HTTP before any socket opens", async () => {
  paragraph(room, "Saved on my phone")
  const { container } = mount({ template: undefined })
  await waitFor(() => expect(container.textContent).toContain("Saved on my phone"))
  expect(calls[0]).toEqual({ method: "GET", url: "http://localhost:3003/collab/cdc_1?token=token" })
})

test("live off never opens the socket, and edits save over HTTP", async () => {
  paragraph(room, "Saved on my phone")
  const onSave = vi.fn()
  const { container } = mount({ live: false, onSave, template: undefined })
  await waitFor(() => expect(onSave).toHaveBeenLastCalledWith("saved"))
  expect(providers[0].shouldConnect).toBe(false)
  const doc: Y.Doc = providers[0].awareness.doc
  act(() => paragraph(doc, "Typed on the laptop"))
  expect(onSave).toHaveBeenLastCalledWith("unsaved")
  await waitFor(() => expect(room.getXmlFragment("document-store").toString()).toContain("Typed on the laptop"), { timeout: 3000 })
  await waitFor(() => expect(onSave).toHaveBeenLastCalledWith("saved"))
  expect(container.querySelector('[contenteditable="true"]')).not.toBeNull()
})

test("a save the room refuses as too large locks the editor", async () => {
  const onSave = vi.fn()
  const { container } = mount({ live: false, onSave, template: undefined })
  await waitFor(() => expect(onSave).toHaveBeenLastCalledWith("saved"))
  vi.stubGlobal("fetch", async () => new Response(null, { status: 413 }))
  act(() => paragraph(providers[0].awareness.doc, "too much"))
  await waitFor(() => expect(onSave).toHaveBeenLastCalledWith("full"), { timeout: 3000 })
  await waitFor(() => expect(container.querySelector('[contenteditable="false"].bn-editor')).not.toBeNull())
})

test("while the socket is connected, edits are left to it", async () => {
  mount({ template: undefined })
  await waitFor(() => expect(providers[0].shouldConnect).toBe(true))
  await waitFor(() => expect(calls).toHaveLength(1))
  providers[0].wsconnected = true
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  try {
    act(() => paragraph(providers[0].awareness.doc, "over the socket"))
    await act(() => vi.advanceTimersByTimeAsync(1300))
  } finally {
    vi.useRealTimers()
  }
  expect(calls.filter((c) => c.method === "POST")).toHaveLength(0)
})

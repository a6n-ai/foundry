// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { readFileSync } from "node:fs"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Editor, type EditorProps } from "../client/editor"
import type { EmailValue } from "../protocol"
import { defaultTheme } from "../theme"

const value = (subject: string): EmailValue => ({ subject, previewText: "", content: { v: 1, surface: "email", mode: "code", theme: defaultTheme, source: "<p>x</p>" } })
const props = (over: Partial<EditorProps> = {}): EditorProps => ({
  surface: "email",
  value: value("One"),
  variables: [],
  onChange: vi.fn(),
  onUploadImage: vi.fn(async () => ({ url: "https://a.co/a.png" })),
  onBeforeConvert: vi.fn(async () => {}),
  ...over,
})

const frameWindow = () => (screen.getByTitle("Email editor") as HTMLIFrameElement).contentWindow!
const say = (message: unknown, over: { source?: Window; origin?: string; channel?: string } = {}) =>
  act(async () => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { channel: over.channel ?? "foundry-editor/1", message },
        source: over.source ?? frameWindow(),
        origin: over.origin ?? window.location.origin,
      }),
    )
  })
const spy = () => vi.spyOn(frameWindow(), "postMessage").mockImplementation(() => {})
const sent = (post: ReturnType<typeof spy>, type: string) => post.mock.calls.map(([data]) => (data as any).message).filter((m) => m.type === type)

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe("Editor", () => {
  it("leaves the frame out of server HTML", () => {
    expect(renderToString(<Editor {...props()} />)).not.toContain("iframe")
  })

  it("sends the value and options once the frame is ready", async () => {
    render(<Editor {...props({ from: "Asha <a@b.co>" })} />)
    const post = spy()
    await say({ type: "ready" })
    expect(sent(post, "init")).toEqual([{ type: "init", value: value("One"), options: expect.objectContaining({ surface: "email", from: "Asha <a@b.co>" }) }])
    expect(post.mock.calls[0]![1]).toBe(window.location.origin)
  })

  it("reports each change once and does not send it back", async () => {
    const p = props()
    const { rerender } = render(<Editor {...p} />)
    const post = spy()
    await say({ type: "ready" })
    await say({ type: "change", value: value("Two") })
    expect(p.onChange).toHaveBeenCalledExactlyOnceWith(value("Two"))
    rerender(<Editor {...p} value={value("Two")} />)
    expect(sent(post, "value")).toEqual([])
    rerender(<Editor {...p} value={value("Restored")} />)
    expect(sent(post, "value")).toEqual([{ type: "value", value: value("Restored") }])
  })

  it("does not send back an older change when the app renders behind the typing", async () => {
    const p = props()
    const { rerender } = render(<Editor {...p} />)
    const post = spy()
    await say({ type: "ready" })
    for (const text of ["a", "ab", "abc"]) await say({ type: "change", value: value(text) })
    rerender(<Editor {...p} value={value("a")} />)
    rerender(<Editor {...p} value={value("abc")} />)
    expect(sent(post, "value")).toEqual([])
    // "ab" was skipped above. Asking for it now is the app restoring it, not an echo.
    rerender(<Editor {...p} value={value("ab")} />)
    expect(sent(post, "value")).toEqual([{ type: "value", value: value("ab") }])
  })

  it("ignores other windows, origins, channels and malformed messages", async () => {
    const p = props()
    render(<Editor {...p} />)
    const change = { type: "change", value: value("Evil") }
    await say(change, { source: window })
    await say(change, { origin: "https://evil.test" })
    await say(change, { channel: "other" })
    await say({ type: "change", value: { subject: 1 } })
    await say({ type: "change", value: { subject: "", previewText: "", content: { v: 1, mode: "visual" } } })
    await say(null)
    expect(p.onChange).not.toHaveBeenCalled()
  })

  it("ignores changes while read only", async () => {
    const p = props({ readOnly: true })
    render(<Editor {...p} />)
    await say({ type: "change", value: value("Two") })
    expect(p.onChange).not.toHaveBeenCalled()
  })

  it("answers uploads and refused conversions", async () => {
    render(<Editor {...props({ onBeforeConvert: () => Promise.reject(new Error("Could not save")) })} />)
    const post = spy()
    await say({ type: "request", id: "1", method: "uploadImage", file: new File(["x"], "a.png", { type: "image/png" }) })
    await say({ type: "request", id: "2", method: "beforeConvert" })
    expect(sent(post, "reply")).toEqual([
      { type: "reply", id: "1", ok: true, result: { url: "https://a.co/a.png" } },
      { type: "reply", id: "2", ok: false, error: "Could not save" },
    ])
  })

  it("gives a picked template, and says so when the app has none", async () => {
    const view = render(<Editor {...props({ onLoadTemplate: async (id) => value(id) })} />)
    const post = spy()
    await say({ type: "request", id: "1", method: "loadTemplate", template: "Diwali" })
    view.rerender(<Editor {...props()} />)
    await say({ type: "request", id: "2", method: "loadTemplate", template: "Diwali" })
    await say({ type: "request", id: "3", method: "loadTemplate" })
    expect(sent(post, "reply")).toEqual([
      { type: "reply", id: "1", ok: true, result: value("Diwali") },
      { type: "reply", id: "2", ok: false, error: "Templates are not available here" },
    ])
  })

  it("points the frame at a problem, again for a new request to the same place", async () => {
    const view = render(<Editor {...props({ show: { blockId: "b1" } })} />)
    const post = spy()
    await say({ type: "ready" })
    view.rerender(<Editor {...props({ show: { blockId: "b1" } })} />)
    expect(sent(post, "show")).toEqual([
      { type: "show", target: { blockId: "b1" } },
      { type: "show", target: { blockId: "b1" } },
    ])
  })

  it("offers Retry when the editor does not load in 10 seconds", async () => {
    render(<Editor {...props()} />)
    await act(async () => void vi.advanceTimersByTime(9_999))
    expect(screen.queryByRole("alert")).toBeNull()
    await act(async () => void vi.advanceTimersByTime(1))
    expect(screen.getByRole("alert").textContent).toContain("Editing is unavailable")
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(screen.getByTitle("Email editor")).toBeTruthy()
    await say({ type: "ready" })
    await act(async () => void vi.advanceTimersByTime(20_000))
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("loads nothing but React in the host app", () => {
    for (const file of ["../client/editor.tsx", "../protocol.ts"]) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8")
      const runtime = [...source.matchAll(/^(?:import|export) (?!type )[^\n]*from "([^"]+)"/gm)].map((m) => m[1])
      expect(runtime.filter((name) => name !== "react" && name !== "../protocol")).toEqual([])
    }
  })
})

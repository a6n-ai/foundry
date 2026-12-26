import { describe, expect, it, vi } from "vitest"
import { forwardEditor } from "../server"

const at = (path: string, init?: RequestInit) => new Request(`https://relay.a6n.ai${path}`, init)
const binding = () => ({ fetch: vi.fn(async (_request: Request) => new Response("ok")) })

describe("forwardEditor", () => {
  it.each(["/", "/_editor", "/_editor/v2/", "/x/_editor/v1/"])("leaves %s to the app", (path) => {
    const editor = binding()
    expect(forwardEditor(at(path), editor)).toBeNull()
    expect(editor.fetch).not.toHaveBeenCalled()
  })

  it("forwards files without the visitor's credentials", async () => {
    const editor = binding()
    const response = await forwardEditor(at("/_editor/v1/assets/a.js?x=1", { headers: { cookie: "s=1", authorization: "Bearer x", "if-none-match": '"e"' } }), editor)
    expect(await response!.text()).toBe("ok")
    const sent = editor.fetch.mock.calls[0]![0]
    expect(sent.url).toBe("https://relay.a6n.ai/_editor/v1/assets/a.js?x=1")
    expect([...sent.headers]).toEqual([["if-none-match", '"e"']])
  })

  it("refuses anything but reads", async () => {
    const editor = binding()
    expect((await forwardEditor(at("/_editor/v1/", { method: "POST", body: "x" }), editor))!.status).toBe(405)
    expect(editor.fetch).not.toHaveBeenCalled()
  })

  it("answers 503 when the editor Worker is down", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const response = await forwardEditor(at("/_editor/v1/"), { fetch: () => Promise.reject(new Error("down")) })
    expect(response!.status).toBe(503)
    expect(response!.headers.get("cache-control")).toBe("no-store")
    expect(log).toHaveBeenCalledOnce()
    log.mockRestore()
  })
})

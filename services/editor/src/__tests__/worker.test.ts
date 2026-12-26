import { fileURLToPath } from "node:url"
import type { EditorContent } from "@foundry/editor/content"
import { EDITOR_PATH, type EditorBinding } from "@foundry/editor/server"
import { defaultTheme } from "@foundry/editor/theme"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createTestHarness } from "wrangler"

// The real Worker in workerd, with the files `vite build` made.
const server = createTestHarness({ workers: [{ configPath: fileURLToPath(new URL("../../wrangler.jsonc", import.meta.url)) }] })
let editor: EditorBinding

beforeAll(async () => {
  await server.listen()
  editor = (await server.getWorker("editor").getExport()) as unknown as EditorBinding
}, 60_000)
afterAll(() => server.close())

const content: EditorContent = {
  v: 1,
  surface: "email",
  mode: "visual",
  theme: defaultTheme,
  blocks: [{ id: "a", type: "paragraph", props: {}, content: [{ type: "text", text: "Hello", styles: {} }], children: [] }],
}

describe("editor worker", () => {
  it("renders", async () => {
    const email = await editor.render(content)
    expect(email.html).toContain("Hello")
    expect(email.text).toContain("Hello")
  })
  it("imports", async () => {
    expect(await editor.fromHtml("<p>Hi</p>")).toMatchObject({ content: { blocks: [{ type: "paragraph" }] }, unsupported: [] })
  })
  it("validates", async () => {
    expect(await editor.validate(content, [])).toEqual([])
  })
  it("refuses content it cannot read", async () => {
    // An RPC promise is also callable, which `rejects` would call.
    await expect((async () => await editor.render({ ...content, v: 2 } as never))()).rejects.toThrow("editor content refused: newer")
  })
  it("serves the page and its hashed files, and nothing else", async () => {
    const page = await server.fetch(EDITOR_PATH)
    expect(page.status).toBe(200)
    expect(page.headers.get("content-security-policy")).toContain("frame-ancestors 'self'")
    const script = /src="(\/_editor\/v1\/assets\/[^"]+\.js)"/.exec(await page.text())![1]!
    const file = await server.fetch(script)
    expect(file.status).toBe(200)
    expect(file.headers.get("cache-control")).toContain("immutable")
    await file.arrayBuffer()
    for (const path of [`${EDITOR_PATH}assets/missing.js`, "/"]) {
      const missing = await server.fetch(path)
      expect(missing.status).toBe(404)
      // The server waits for every response to be read before it closes.
      await missing.arrayBuffer()
    }
  })
})

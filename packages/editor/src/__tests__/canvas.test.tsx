// @vitest-environment jsdom
import { BlockNoteEditor } from "@blocknote/core"
import { BlockNoteViewRaw } from "@blocknote/react"
import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { readBlocks, toPartialBlocks } from "../app/document"
import { INSERT_ITEMS, insertBlock } from "../app/items"
import { type EmailEditor, emailSchema } from "../app/schema"
import { type Block, EMAIL_BLOCKS, parseContent } from "../content"
import { fromHtml } from "../email/from-html"
import { renderEmail } from "../email/render"
import { defaultTheme } from "../theme"

const make = (blocks: Block[] = []): EmailEditor => {
  const editor = BlockNoteEditor.create({ schema: emailSchema, initialContent: toPartialBlocks(blocks) }) as EmailEditor
  render(<BlockNoteViewRaw editor={editor} />)
  return editor
}
const content = (editor: EmailEditor) => ({ v: 1 as const, surface: "email" as const, mode: "visual" as const, theme: defaultTheme, blocks: readBlocks(editor) })
const types = (blocks: Block[]): string => blocks.map((b) => (b.children.length ? `${b.type}(${types(b.children)})` : b.type)).join(",")

beforeAll(() => {
  window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
  document.elementFromPoint ??= () => null
})
afterEach(cleanup)

describe("email canvas", () => {
  it("knows exactly the blocks that can be saved and sent", () => {
    expect(Object.keys(emailSchema.blockSpecs).sort()).toEqual([...EMAIL_BLOCKS].sort())
  })

  it.each(INSERT_ITEMS.map((item) => [item.title, item] as const))("inserts %s as content that saves and renders", async (_title, item) => {
    const editor = make()
    insertBlock(editor, item.block())
    const parsed = parseContent(content(editor))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) await expect(renderEmail(parsed.content)).resolves.toBeTruthy()
    expect(types(readBlocks(editor))).toContain(item.block().type)
  })

  it("puts a new layout after the one the cursor is in", () => {
    const editor = make()
    const two = INSERT_ITEMS.find((i) => i.title === "2 columns")!
    insertBlock(editor, two.block())
    insertBlock(editor, two.block())
    expect(types(readBlocks(editor))).toMatch(/^columnList\(.*\),columnList\(/)
  })

  it("keeps both columns when one is emptied", () => {
    const editor = make()
    insertBlock(editor, INSERT_ITEMS.find((i) => i.title === "2 columns")!.block())
    const list = editor.document.find((b) => b.type === "columnList")!
    editor.removeBlocks([list.children[0]!.children[0]!.id])
    expect(editor.document.find((b) => b.type === "columnList")!.children).toHaveLength(2)
  })

  it("leaves theme values out until someone sets them", () => {
    const editor = make()
    insertBlock(editor, INSERT_ITEMS.find((i) => i.title === "Button")!.block())
    const button = readBlocks(editor).find((b) => b.type === "button")!
    expect(button.props).not.toHaveProperty("background")
    expect(button.props).not.toHaveProperty("radius")
  })

  it("does not save upload progress", () => {
    const editor = make()
    insertBlock(editor, { type: "picture", props: { status: "uploading" } })
    expect(readBlocks(editor).find((b) => b.type === "picture")!.props).not.toHaveProperty("status")
  })

  it("opens imported HTML and saves it unchanged", () => {
    const { content: imported } = fromHtml('<h1>Hi {{contact.first_name|there}}</h1><p>A <b>b</b> <a href="https://a.co">c</a></p><table style="color:red"><tr><td>x</td></tr></table>')
    if (imported.mode !== "visual") throw new Error("expected blocks")
    const first = readBlocks(make(imported.blocks))
    expect(types(first)).toContain("heading,paragraph,html")
    expect(readBlocks(make(first))).toEqual(first)
  })
})

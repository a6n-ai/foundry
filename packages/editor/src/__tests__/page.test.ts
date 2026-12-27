// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { itemsFor } from "../app/items"
import { schemaFor } from "../app/schema"
import { type Block, type EditorContent, PAGE_BLOCKS, parseContent } from "../content"
import { renderEmail } from "../email/render"
import { hasPreferences, PREFERENCES_SLOT, preferencesBlock } from "../page"
import { defaultTheme } from "../theme"
import { validate } from "../validate"

const text = (id: string, value: string): Block => ({ id, type: "paragraph", props: {}, content: [{ type: "text", text: value, styles: {} }], children: [] })
const page = (blocks: Block[]) => ({ v: 1, surface: "page", mode: "visual", theme: defaultTheme, blocks }) as EditorContent

describe("a page", () => {
  it("takes its own blocks and refuses HTML, at any depth", () => {
    expect(parseContent(page([text("a", "Hi"), preferencesBlock("choices")])).ok).toBe(true)
    const html: Block = { id: "h", type: "html", props: { code: "<script>1</script>" }, children: [] }
    expect(parseContent(page([html]))).toEqual({ ok: false, reason: "invalid" })
    expect(parseContent(page([{ id: "s", type: "section", props: {}, children: [html] }]))).toEqual({ ok: false, reason: "invalid" })
    expect(parseContent({ v: 1, surface: "page", mode: "code", theme: defaultTheme, source: "<p>Hi</p>" })).toEqual({ ok: false, reason: "invalid" })
  })

  it("keeps its fixed block out of emails", () => {
    expect(parseContent({ ...page([preferencesBlock("choices")]), surface: "email" })).toEqual({ ok: false, reason: "invalid" })
  })

  it("renders one slot that text cannot fake", async () => {
    const { html } = await renderEmail(page([text("a", PREFERENCES_SLOT), preferencesBlock("choices")]))
    expect(html.split(PREFERENCES_SLOT)).toHaveLength(2)
    expect(html).toContain('name="viewport"')
  })

  it("finds the fixed block inside a section", () => {
    expect(hasPreferences([{ id: "s", type: "section", props: {}, children: [preferencesBlock("result")] }])).toBe(true)
    expect(hasPreferences([text("a", "Hi")])).toBe(false)
  })

  it("says that the sender's fields do not work on it", () => {
    expect(validate(page([text("a", "{{unsubscribe_url}}")]), [])).toMatchObject([{ level: "error", code: "unknown_variable" }])
  })

  it("offers and holds only blocks a page can save", () => {
    expect(Object.keys(schemaFor("page").blockSpecs).sort()).toEqual([...PAGE_BLOCKS].sort())
    const offered = itemsFor("page").map((item) => item.title)
    for (const title of ["HTML", "Table", "Social links", "Unsubscribe"]) expect(offered).not.toContain(title)
    expect(offered).toContain("Button")
  })
})

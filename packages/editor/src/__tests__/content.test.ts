import { describe, expect, it } from "vitest"
import { type EditorContent, parseContent } from "../content"
import { defaultTheme } from "../theme"

const p = (text: string) => ({ id: "p1", type: "paragraph", props: {}, content: [{ type: "text", text, styles: {} }], children: [] })
const visual = (blocks: unknown[], theme: unknown = defaultTheme) => ({ v: 1, surface: "email", mode: "visual", theme, blocks })
const code = (source: string) => ({ v: 1, surface: "email", mode: "code", theme: defaultTheme, source })

describe("parseContent", () => {
  it("keeps valid visual content unchanged", () => {
    const content = visual([
      p("Hi"),
      { id: "c", type: "columnList", props: { gap: 16 }, children: [
        { id: "c1", type: "column", props: { width: 50 }, children: [{ id: "b", type: "button", props: { href: "https://a.co" }, content: [{ type: "variable", props: { name: "contact.first_name", fallback: "there" } }], children: [] }] },
        { id: "c2", type: "column", props: { width: 50 }, children: [] },
      ] },
    ])
    expect(parseContent(content)).toEqual({ ok: true, content })
  })

  it("keeps code content byte for byte", () => {
    const content = code("<p>\r\n  Hi  </p>\n") as EditorContent
    expect(parseContent(content)).toEqual({ ok: true, content })
  })

  it("reports content from a newer editor", () => {
    expect(parseContent({ ...visual([]), v: 2, extra: true })).toEqual({ ok: false, reason: "newer" })
  })

  it.each([
    ["an unknown block", visual([{ ...p("x"), type: "marquee" }])],
    ["an unknown block inside a column", visual([{ id: "c", type: "columnList", props: {}, children: [{ id: "d", type: "column", props: {}, children: [{ ...p("x"), type: "marquee" }] }] }])],
    ["a colour that carries CSS", visual([], { ...defaultTheme, text: "red;}body{display:none" })],
    ["a font that carries CSS", visual([], { ...defaultTheme, font: "Arial;}*{color:red" })],
    ["a script logo", visual([], { ...defaultTheme, logo: "javascript:alert(1)" })],
    ["no version", { surface: "email" }],
    ["null", null],
  ])("refuses %s", (_name, input) => {
    expect(parseContent(input)).toEqual({ ok: false, reason: "invalid" })
  })

  it("counts bytes, not characters, against 500 KB", () => {
    expect(parseContent(code("a".repeat(499_000))).ok).toBe(true)
    expect(parseContent(code("é".repeat(260_000)))).toEqual({ ok: false, reason: "too_large" })
  })
})

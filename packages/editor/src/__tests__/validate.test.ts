import { describe, expect, it } from "vitest"
import type { Block, EditorContent, Inline } from "../content"
import { defaultTheme } from "../theme"
import { validate } from "../validate"

const vars = [
  { name: "contact.first_name", label: "First name", sample: "Asha" },
  { name: "data.url", label: "Order link", sample: "https://a.co" },
  { name: "unsubscribe_url", label: "Unsubscribe link", sample: "#" },
  { name: "postal_address", label: "Address", sample: "1 Road" },
]
const block = (type: Block["type"], props: Block["props"] = {}, content?: Inline[], children: Block[] = []): Block => ({ id: type, type, props, content, children })
const variable = (name: string, fallback = ""): Inline => ({ type: "variable", props: { name, fallback } })
const visual = (...blocks: Block[]): EditorContent => ({ v: 1, surface: "email", mode: "visual", theme: defaultTheme, blocks })
const code = (source: string): EditorContent => ({ v: 1, surface: "email", mode: "code", theme: defaultTheme, source })
const codes = (c: EditorContent) => validate(c, vars).map((p) => `${p.level}:${p.code}`)

describe("validate", () => {
  it("accepts a clean email", () => {
    expect(validate(visual(block("paragraph", {}, [variable("contact.first_name", "there")]), block("button", { href: "https://a.co" })), vars)).toEqual([])
  })
  it("names an unknown variable and its block", () => {
    expect(validate(visual(block("paragraph", {}, [variable("nope", "x")])), vars)).toEqual([{ level: "error", code: "unknown_variable", blockId: "paragraph", detail: "nope" }])
  })
  it("finds variables typed as text, in HTML blocks and in code", () => {
    expect(codes(visual(block("paragraph", {}, [{ type: "text", text: "{{nope|x}}", styles: {} }])))).toEqual(["error:unknown_variable"])
    expect(codes(visual(block("html", { code: "<b>{{nope|x}}</b>" })))).toEqual(["error:unknown_variable"])
    expect(codes(code("<b>{{nope|x}}</b>"))).toEqual(["error:unknown_variable"])
  })
  it("warns when a personal value has no fallback, but not for system fields", () => {
    expect(codes(visual(block("paragraph", {}, [variable("contact.first_name"), variable("postal_address"), variable("footer"), variable("unsubscribe_url")])))).toEqual(["warning:missing_fallback"])
  })
  it("checks links in buttons, text and nested blocks", () => {
    expect(codes(visual(block("button", { href: "" })))).toEqual(["warning:empty_link"])
    expect(codes(visual(block("button", { href: " JavaScript:alert(1)" })))).toEqual(["error:bad_link"])
    expect(codes(visual(block("section", {}, undefined, [block("paragraph", {}, [{ type: "link", href: "data:text/html,x", content: [] }])])))).toEqual(["error:bad_link"])
  })
  it("accepts mail, phone and variable links", () => {
    for (const href of ["mailto:a@b.co", "tel:+911234", "{{unsubscribe_url}}"]) expect(codes(visual(block("button", { href })))).toEqual([])
    expect(codes(visual(block("button", { href: "{{data.url|https://a.co}}" })))).toEqual([])
  })
  it("warns about an image without alt text", () => {
    expect(codes(visual(block("picture", { src: "https://a.co/a.png", alt: " " })))).toEqual(["warning:missing_alt"])
  })
  it("warns once when code is over 102 KB", () => {
    expect(codes(code("a".repeat(103 * 1024)))).toEqual(["warning:too_big"])
  })
})

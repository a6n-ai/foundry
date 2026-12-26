import { describe, expect, it } from "vitest"
import { type Block, EMAIL_BLOCKS, type EditorContent, type Inline } from "../content"
import { renderEmail } from "../email/render"
import { defaultTheme } from "../theme"

const say = (text: string, styles = {}): Inline => ({ type: "text", text, styles })
const block = (type: Block["type"], props: Block["props"] = {}, content?: Block["content"], children: Block[] = []): Block => ({ id: type, type, props, content, children })
const visual = (...blocks: Block[]): EditorContent => ({ v: 1, surface: "email", mode: "visual", theme: defaultTheme, blocks })
const html = async (...blocks: Block[]) => (await renderEmail(visual(...blocks))).html

const columns = (...widths: number[]) =>
  block("columnList", { gap: 16 }, undefined, widths.map((width, i) => ({ ...block("column", { width }, undefined, [block("paragraph", {}, [say(`col ${i}`)])]), id: `c${i}` })))

const samples: Record<(typeof EMAIL_BLOCKS)[number], [Block, string]> = {
  paragraph: [block("paragraph", {}, [say("Para")]), "Para"],
  heading: [block("heading", { level: 2 }, [say("Head")]), "<h2"],
  bulletListItem: [block("bulletListItem", {}, [say("Dot")]), "<ul"],
  numberedListItem: [block("numberedListItem", {}, [say("One")]), "<ol"],
  quote: [block("quote", {}, [say("Said")]), "<blockquote"],
  divider: [block("divider"), "<hr"],
  table: [block("table", {}, { type: "tableContent", columnWidths: [null], headerRows: 1, rows: [{ cells: [[say("Name")]] }, { cells: [{ type: "tableCell", props: {}, content: [say("Asha")] }] }] }), "Asha"],
  picture: [block("picture", { src: "https://a.co/a.png", alt: "Tiffin" }), 'alt="Tiffin"'],
  button: [block("button", { href: "https://a.co/buy" }, [say("Buy")]), 'href="https://a.co/buy"'],
  section: [block("section", { background: "#eeeeee", padding: 24 }, undefined, [block("paragraph", {}, [say("In")])]), "#eeeeee"],
  columnList: [columns(50, 50), "col 1"],
  column: [columns(50, 50), "col 0"],
  social: [block("social", { instagram: "https://instagram.com/a" }), "Instagram"],
  footer: [block("footer"), "{{footer}}"],
  html: [block("html", { code: "<center>Raw</center>" }), "<center>Raw</center>"],
}

describe("renderEmail", () => {
  it("returns code content byte for byte", async () => {
    const source = "<p>\r\n Hi {{contact.first_name}} </p>\n"
    expect((await renderEmail({ v: 1, surface: "email", mode: "code", theme: defaultTheme, source })).html).toBe(source)
  })

  it.each(EMAIL_BLOCKS)("renders %s", async (type) => {
    const [sample, expected] = samples[type]
    expect(await html(sample)).toContain(expected)
  })

  it("names a block it cannot render", async () => {
    await expect(html({ ...block("paragraph"), type: "marquee" as never })).rejects.toThrow('No email output for block "marquee"')
  })

  it("lays columns out as table cells that stack on phones", async () => {
    const out = await html(columns(75, 25))
    expect(out).toMatch(/<td[^>]*class="fe-stack"[^>]*width:75%/)
    expect(out).toMatch(/<td[^>]*class="fe-stack"[^>]*width:25%/)
    expect(out).toMatch(/@media[^{]*max-width:\s*600px[^{]*\{\s*\.fe-stack/)
  })

  it("numbers a run of list items in one list", async () => {
    const out = await html(block("numberedListItem", {}, [say("a")]), block("numberedListItem", {}, [say("b")]), block("paragraph", {}, [say("c")]))
    expect(out.match(/<ol/g)).toHaveLength(1)
    expect(out.match(/<li/g)).toHaveLength(2)
  })

  it("escapes typed markup", async () => {
    expect(await html(block("paragraph", {}, [say("<script>x</script>")]))).toContain("&lt;script&gt;x&lt;/script&gt;")
  })

  it("keeps line breaks and text styles", async () => {
    const out = await html(block("paragraph", {}, [say("a\nb", { bold: true })]))
    expect(out).toMatch(/<strong>a<br\/?>b<\/strong>/)
  })

  it("writes variables as tokens and escapes the fallback", async () => {
    const variable = (fallback: string): Inline => ({ type: "variable", props: { name: "contact.first_name", fallback } })
    expect(await html(block("paragraph", {}, [variable("")]))).toContain("{{contact.first_name}}")
    expect(await html(block("paragraph", {}, [variable('"<b>')]))).toContain("{{contact.first_name|&quot;&lt;b&gt;}}")
  })

  it("writes explicit fields for a template footer", async () => {
    const out = await html(block("footer", { fields: true }))
    expect(out).toContain('href="{{unsubscribe_url}}"')
    expect(out).toContain("{{postal_address}}")
    expect(out).not.toContain("{{footer}}")
  })

  it("never writes a script link or CSS smuggled in a colour", async () => {
    const out = await html(
      block("button", { href: "javascript:alert(1)", background: "red;position:fixed" }, [say("Go")]),
      block("paragraph", {}, [{ type: "link", href: "javascript:alert(2)", content: [{ type: "text", text: "Link", styles: {} }] }]),
    )
    expect(out).not.toMatch(/javascript:|position:fixed/)
    expect(out).toContain("Go")
    expect(out).toContain("Link")
  })

  it("writes plain text with link addresses and no tags", async () => {
    const { text } = await renderEmail(visual(block("paragraph", {}, [say("Hello")]), block("button", { href: "https://a.co/buy" }, [say("Buy")])))
    expect(text).toContain("Hello")
    expect(text).toContain("https://a.co/buy")
    expect(text).not.toMatch(/<[a-z]/i)
  })

  it("gives the same output twice", async () => {
    const content = visual(...EMAIL_BLOCKS.map((type) => samples[type][0]))
    expect(await renderEmail(content)).toEqual(await renderEmail(content))
  })
})

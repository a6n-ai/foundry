import { describe, expect, it } from "vitest"
import { type Block, type EditorContent, parseContent } from "../content"
import { fromHtml } from "../email/from-html"
import { renderEmail } from "../email/render"

const blocksOf = (content: EditorContent): Block[] => {
  if (content.mode !== "visual") throw new Error("expected visual content")
  return content.blocks
}
const shape = (html: string) => blocksOf(fromHtml(html).content).map((b) => ({ type: b.type, props: b.props, content: b.content }))
const text = (value: string, styles = {}) => ({ type: "text", text: value, styles })

const STYLED_TABLE = '<table width="100%" style="background:#ffe8cc"><tbody><tr><td style="padding:24px">Diwali <b>offer</b></td></tr></tbody></table>'

const FIXTURES: Record<string, { html: string; words: string[] }> = {
  "written in Relay": {
    html: '<h2>Hello</h2><p>Hi <strong>{{contact.first_name|there}}</strong>, <a href="https://a.co" target="_blank" rel="noopener">order here</a></p><ul><li><p>Paneer</p></li><li><p>Dal</p></li></ul><blockquote><p>Tasty</p><p>Fresh</p></blockquote><hr><p>Bye</p>',
    words: ["Hello", "order here", "Paneer", "Dal", "Tasty", "Fresh", "Bye"],
  },
  "newsletter tables": {
    html: `<!DOCTYPE html><html><head><title>News</title><style>.a{color:#b00}</style></head><body style="margin:0;background-color:#fafafa"><!--[if mso]><p>Outlook</p><![endif]-->${STYLED_TABLE}<p class="a">Red words</p><p>Plain end</p></body></html>`,
    words: ["Diwali", "offer", "Red words", "Plain end"],
  },
  "plain text": { html: "Just text<br>second line &amp; more", words: ["Just text", "second line &amp; more"] },
  broken: { html: "<div><p>One<p>Two<b>bold<table><tr><td>Cell<ul><li>Item", words: ["One", "Two", "bold", "Cell", "Item"] },
}

describe("fromHtml", () => {
  it("turns simple markup into blocks", () => {
    expect(shape('<h2>Title</h2><p>Hi <strong>you</strong></p><ul><li>A</li></ul><ol><li>B</li></ol><hr><img src="https://a.co/a.png" alt="Pic" width="200">')).toEqual([
      { type: "heading", props: { level: 2 }, content: [text("Title")] },
      { type: "paragraph", props: {}, content: [text("Hi "), text("you", { bold: true })] },
      { type: "bulletListItem", props: {}, content: [text("A")] },
      { type: "numberedListItem", props: {}, content: [text("B")] },
      { type: "divider", props: {}, content: undefined },
      { type: "picture", props: { src: "https://a.co/a.png", alt: "Pic", width: 200 }, content: undefined },
    ])
  })

  it("keeps links, and a linked image as one picture", () => {
    expect(shape('<p><a href="https://a.co">Go</a></p><a href="https://b.co"><img src="https://a.co/a.png"></a>')).toEqual([
      { type: "paragraph", props: {}, content: [{ type: "link", href: "https://a.co", content: [text("Go")] }] },
      { type: "picture", props: { src: "https://a.co/a.png", alt: "", href: "https://b.co" }, content: undefined },
    ])
  })

  it("keeps a styled table as one HTML block and counts it", () => {
    const { content, unsupported } = fromHtml(`<p>Hi</p>${STYLED_TABLE}<p>Bye</p>`)
    expect(blocksOf(content).map((b) => b.type)).toEqual(["paragraph", "html", "paragraph"])
    expect(blocksOf(content)[1]!.props.code).toBe(STYLED_TABLE)
    expect(unsupported).toEqual([{ tag: "table", count: 1 }])
  })

  it("never drops styling silently", () => {
    expect(shape('<p style="font-size:30px">Big</p>')).toEqual([{ type: "html", props: { code: '<p style="font-size:30px">Big</p>' }, content: undefined }])
  })

  it("turns tokens into variables and a lone footer token into the footer", () => {
    expect(shape("<p>Hi {{contact.first_name|there}}</p><div>{{footer}}</div>")).toEqual([
      { type: "paragraph", props: {}, content: [text("Hi "), { type: "variable", props: { name: "contact.first_name", fallback: "there" } }] },
      { type: "footer", props: {}, content: undefined },
    ])
  })

  it("removes scripts, event handlers and script links, and says so", async () => {
    const { content, unsupported } = fromHtml('<script>steal()</script><div class="x" onclick="steal()"><a href=" java\nscript:steal()">Go</a></div><p>ok</p>')
    expect(JSON.stringify(content)).not.toMatch(/steal|onclick/)
    expect(unsupported).toEqual(expect.arrayContaining([{ tag: "script", count: 1 }, { tag: "onclick", count: 1 }, { tag: "script link", count: 1 }]))
    expect((await renderEmail(content)).html).toContain("Go")
  })

  it("keeps style rules and Outlook comments", () => {
    const { content } = fromHtml(FIXTURES["newsletter tables"]!.html)
    const code = blocksOf(content).filter((b) => b.type === "html").map((b) => b.props.code).join("")
    expect(code).toContain(".a{color:#b00}")
    expect(code).toContain("<!--[if mso]><p>Outlook</p><![endif]-->")
    expect(content.theme.page).toBe("#fafafa")
  })

  it.each(Object.entries(FIXTURES))("keeps all visible text: %s", async (_name, { html, words }) => {
    const { content } = fromHtml(html)
    expect(parseContent(content).ok).toBe(true)
    const out = (await renderEmail(content)).html
    for (const word of words) expect(out).toContain(word)
  })

  it("gives every block its own id", () => {
    const ids: string[] = []
    const walk = (list: Block[]) => list.forEach((b) => (ids.push(b.id), walk(b.children)))
    walk(blocksOf(fromHtml("<ul><li>A<ul><li>B</li></ul></li><li>C</li></ul><p>D</p>").content))
    expect(ids).toHaveLength(4)
    expect(new Set(ids).size).toBe(4)
  })

  // Compares sizes, not seconds: a busy CI machine is slow at both.
  it("takes about ten times longer for ten times the HTML, not a hundred", () => {
    const best = (paragraphs: number) => {
      const html = "<p>Hi <b>you</b></p>".repeat(paragraphs)
      return Math.min(
        ...[1, 2, 3].map(() => {
          const start = performance.now()
          fromHtml(html)
          return performance.now() - start
        }),
      )
    }
    best(2_500)
    expect(best(25_000) / best(2_500)).toBeLessThan(40)
  }, 30_000)

  it("leaves absurdly deep markup in code mode instead of crashing", () => {
    const html = "<div>".repeat(50_000) + "x"
    expect(fromHtml(html)).toMatchObject({ content: { mode: "code", source: html }, unsupported: [{ tag: "deep nesting", count: 1 }] })
    // Checks that it survives, not how fast: a busy CI runner needed over 5 seconds.
  }, 30_000)
})

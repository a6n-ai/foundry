import { pretty } from "react-email"
import { describe, expect, it } from "vitest"
import { formatHtml } from "../app/format-html"
import { STARTERS } from "../app/starters"
import type { Block, Inline } from "../content"
import { fromHtml } from "../email/from-html"
import { renderEmail } from "../email/render"
import { FOOTER_LAYOUTS } from "../footer"
import { defaultTheme, type Theme } from "../theme"

const t = (text: string, styles: Record<string, unknown> = {}): Inline => ({ type: "text", text, styles }) as Inline
let id = 0
const b = (type: Block["type"], props: Block["props"] = {}, content?: Block["content"], children: Block[] = []): Block => ({ id: `b${++id}`, type, props, ...(content ? { content } : {}), children })
const name: Inline = { type: "variable", props: { name: "contact.first_name", fallback: "there" } }

const EMAILS: Record<string, Block[]> = {
  "text, marks, links and variables": [
    b("heading", { level: 2, textAlignment: "center" }, [t("Menu")]),
    b("paragraph", { textColor: "#aa0000" }, [t("Hi "), name, t(", "), t("bold", { bold: true, italic: true }), t(" and "), t("red", { textColor: "#ff0000" }), t("."), t("\n"), t("Line two")]),
    b("paragraph", {}, [t("See "), { type: "link", href: "https://a.test/x?a=1&b=2", content: [t("the menu")] } as Inline, t(" now")]),
    b("paragraph", {}, []),
    b("quote", {}, [t("Best dal")]),
  ],
  lists: [
    b("bulletListItem", {}, [t("One")], [b("numberedListItem", {}, [t("Inner")])]),
    b("bulletListItem", {}, [t("Two")]),
    b("numberedListItem", {}, [t("First")]),
  ],
  "images, buttons, divider and footer": [
    b("picture", { src: "https://a.test/i.png", alt: "Lunch", width: 320, radius: 8 }),
    b("picture", { src: "https://a.test/i.png", alt: "", href: "https://a.test" }),
    b("button", { href: "https://a.test", textAlignment: "center" }, [t("Order")]),
    b("button", { href: "https://a.test", background: "#00aa00", color: "#000000", radius: 20 }, [t("Hi "), name]),
    b("button", {}, [t("No link")]),
    b("divider"),
    b("social", { instagram: "https://instagram.com/a", website: "https://a.test" }),
    b("footer", { fields: true }),
  ],
  "every footer design": Object.keys(FOOTER_LAYOUTS).map((layout) => b("footer", { fields: true, layout })),
  ...Object.fromEntries(STARTERS.map((starter) => [`ready-made ${starter.name}`, starter.blocks().filter((block) => block.type !== "picture")])), // an image not chosen yet is not sent
  "sections, columns and tables": [
    b("section", { background: "#f4f4f5", padding: 32, radius: 8 }, undefined, [
      b("paragraph", {}, [t("Inside")]),
      b("columnList", { gap: 24 }, undefined, [
        b("column", { width: 60 }, undefined, [b("paragraph", {}, [t("Left")]), b("button", { href: "https://a.test" }, [t("Go")])]),
        b("column", { width: 40 }, undefined, [b("picture", { src: "https://a.test/i.png", alt: "x" })]),
      ]),
    ]),
    b("columnList", {}, undefined, [1, 2, 3].map((n) => b("column", { width: 50 }, undefined, [b("paragraph", {}, [t(`C${n}`)])]))),
    b("table", {}, { type: "tableContent", columnWidths: [null, null], headerRows: 1, rows: [{ cells: [[t("Day")], [t("Dish")]] }, { cells: [[t("Mon")], [t("Dal")]] }] } as unknown as Block["content"]),
  ],
}

const THEMES: Record<string, Theme> = {
  default: defaultTheme,
  custom: { ...defaultTheme, page: "#eeeeee", body: "#fffff0", text: "#222222", link: "#aa0000", width: 640, font: "Georgia, serif", logo: "https://a.test/logo.png", button: { background: "#123456", color: "#fefefe", radius: 12 } },
}

const email = (blocks: Block[], theme: Theme) => renderEmail({ v: 1, surface: "email", mode: "visual", theme, blocks })
const types = (blocks: Block[]): unknown[] => blocks.map((x) => (x.children.length ? [x.type, types(x.children)] : x.type))
const read = (html: string, theme: Theme) => {
  const { content, unsupported } = fromHtml(html, theme)
  if (content.mode !== "visual") throw new Error("expected blocks")
  return { content, blocks: content.blocks, unsupported }
}

describe("our own HTML back to blocks", () => {
  for (const [themeName, theme] of Object.entries(THEMES)) {
    for (const [label, blocks] of Object.entries(EMAILS)) {
      it(`${label}, ${themeName} theme`, async () => {
        const { html } = await email(blocks, theme)
        const back = read(html, theme)
        expect(back.unsupported).toEqual([])
        expect(types(back.blocks)).toEqual(types(blocks))
        expect(back.content.theme).toEqual(theme)
        expect((await renderEmail(back.content)).html).toBe(html)
      })
      it(`${label}, ${themeName} theme, after Format`, async () => {
        const { html } = await email(blocks, theme)
        for (const format of [formatHtml, pretty]) {
          expect(types(read(await format(html), theme).blocks)).toEqual(types(blocks))
        }
      })
    }
  }

  it("puts the address and the link in every footer design", async () => {
    for (const layout of [...Object.keys(FOOTER_LAYOUTS), "unknown"]) {
      const { html } = await email([b("footer", { fields: true, layout })], defaultTheme)
      expect(html).toContain("{{postal_address}}")
      expect(html).toContain('href="{{unsubscribe_url}}"')
    }
  })

  it("takes in edits a block can hold", async () => {
    const { html } = await email([b("paragraph", {}, [t("Old")]), b("button", { href: "https://a.test" }, [t("Go")])], defaultTheme)
    const { blocks, content } = read(html.replace("Old", "New").replace("background:#171717", "background:#ff0000").replaceAll("max-width:600px", "max-width:500px"), defaultTheme)
    expect(blocks[0]).toMatchObject({ type: "paragraph", content: [{ text: "New" }] })
    expect(blocks[1]).toMatchObject({ type: "button", props: { background: "#ff0000" } })
    expect(content.theme.width).toBe(500)
  })

  it("keeps a part as HTML when a block would lose an edit, and leaves the rest editable", async () => {
    const { html } = await email([b("paragraph", {}, [t("Small")]), b("paragraph", {}, [t("Fine")])], defaultTheme)
    const { blocks } = read(html.replace("font-size:16px", "font-size:11px"), defaultTheme)
    expect(blocks.map((x) => x.type)).toEqual(["html", "paragraph"])
    expect(blocks[0]!.props.code).toContain("font-size:11px")
  })

  it("keeps anything added around the email", async () => {
    const { html } = await email([b("paragraph", {}, [t("Middle")])], defaultTheme)
    const { blocks } = read(html.replace(/(<body[^>]*>)/, "$1<p>Top</p>").replace("</body>", "<p>Bottom</p></body>").replace("</head>", "<style>.x{color:red}</style></head>"), defaultTheme)
    expect(JSON.stringify(blocks)).toMatch(/\.x\{color:red\}.*Top.*Middle.*Bottom/)
  })
})

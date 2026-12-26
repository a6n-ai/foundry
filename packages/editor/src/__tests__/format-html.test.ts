import { describe, expect, it } from "vitest"
import { formatHtml } from "../app/format-html"
import { fromHtml } from "../email/from-html"
import { renderEmail } from "../email/render"
import { defaultTheme } from "../theme"

const blocks = [
  { id: "a", type: "heading", props: { level: 2 }, content: [{ type: "text", text: "Menu", styles: {} }], children: [] },
  { id: "b", type: "paragraph", props: {}, content: [{ type: "text", text: "Hi ", styles: {} }, { type: "text", text: "bold", styles: { bold: true } }, { type: "text", text: ", eat", styles: {} }], children: [] },
  { id: "c", type: "button", props: { href: "https://a.test" }, content: [{ type: "text", text: "Order", styles: {} }], children: [] },
] as never
const email = () => renderEmail({ v: 1, surface: "email", mode: "visual", theme: defaultTheme, blocks })

describe("formatHtml", () => {
  it("lays a one-line email out over many lines", async () => {
    const { html } = await email()
    expect(html.split("\n").length).toBeLessThan(5)
    const lines = (await formatHtml(html)).split("\n")
    expect(lines.length).toBeGreaterThan(30)
    expect(lines.some((line) => line.trim() === "</table>")).toBe(true)
  })

  it("still turns back into the same blocks", async () => {
    const result = fromHtml(await formatHtml((await email()).html), defaultTheme)
    expect(result.unsupported).toEqual([])
    expect((result.content as { blocks: { type: string }[] }).blocks.map((b) => b.type)).toEqual(["heading", "paragraph", "button"])
  })

  it("adds no space a reader would see, and keeps variables and Outlook comments", async () => {
    const out = await formatHtml('<p>a<b>b</b>c {{contact.first_name}}</p><!--[if mso]><table><tr><td><![endif]--><p>x</p><!--[if mso]></td></tr></table><![endif]-->')
    expect(out).toContain("a<b>b</b>c {{contact.first_name}}")
    expect(out).toContain("<!--[if mso]>")
    expect(out).toContain("<![endif]-->")
  })

  it("refuses HTML it cannot parse", async () => {
    await expect(formatHtml("<p><b>x</p></div>")).rejects.toThrow()
  })
})

it("leaves React's page notes out of the email", async () => {
  expect((await email()).html).not.toMatch(/<!--(\/?\$|html|head|body)-->/)
})

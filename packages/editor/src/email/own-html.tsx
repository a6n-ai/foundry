import { type ChildNode, type Element, isComment, isTag, isText } from "domhandler"
import { DomUtils, parseDocument } from "htmlparser2"
import { renderToStaticMarkup } from "react-dom/server"
import type { Block, Inline } from "../content"
import { FOOTER_LAYOUTS } from "../footer"
import { type Theme, themeSchema } from "../theme"
import { Blocks, EMAIL_CLASS, SOCIAL_NETWORKS, STACK_CLASS, STACK_CSS } from "./blocks"

// Reads the HTML our own renderer writes back into blocks. Every block read is rendered again and compared with the
// HTML it came from, so a hand edit that a block cannot hold keeps that part as HTML instead of being lost.

type Make = (type: Block["type"], props?: Block["props"], content?: Inline[], children?: Block[]) => Block
type Tools = {
  make: Make
  /** The nodes as inline content, allowing the styles our renderer writes, or null. */
  inline: (nodes: ChildNode[]) => Inline[] | null
  convert: (nodes: ChildNode[]) => Block[]
}

const HEX = /^#[0-9a-f]{6}$/i
const TIGHT = "table|tbody|tr|td|th|p|h1|h2|h3|ul|ol|li|blockquote|div|hr|br|img"
const TIGHT_TAG = new RegExp(`[ \\t\\r\\n\\f]*(</?(?:${TIGHT})(?: [^>]*)?>)[ \\t\\r\\n\\f]*`, "g")

const solid = (nodes: ChildNode[]) => nodes.filter((node) => !isComment(node) && !(isText(node) && !/[^ \t\r\n\f]/.test(node.data)))
const kids = (el: Element): Element[] => el.children.filter(isTag)

export function styleOf(el: Element): Record<string, string> {
  const out: Record<string, string> = {}
  for (const rule of (el.attribs.style ?? "").split(";")) {
    const at = rule.indexOf(":")
    if (at > 0) out[rule.slice(0, at).trim().toLowerCase()] = rule.slice(at + 1).trim()
  }
  return out
}

/** One spelling for HTML that shows the same thing, so formatting the code does not count as an edit. */
function normal(nodes: ChildNode[]): string {
  const write = (node: ChildNode): string => {
    if (isText(node)) return node.data.replace(/[ \t\r\n\f]+/g, " ").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    // React adds a preload hint when it renders an image outside a page.
    if (!isTag(node) || (node.name === "link" && node.attribs.rel === "preload")) return ""
    const attrs = Object.keys(node.attribs)
      .sort()
      .map((name) => {
        const value = name === "style" ? (node.attribs.style ?? "").split(";").map((rule) => rule.trim().replace(/\s*([:,])\s*/g, "$1").replace(/\s+/g, " ")).filter(Boolean).join(";") : node.attribs[name]!
        return ` ${name}="${value.replace(/"/g, "'").replace(/</g, "&lt;").replace(/>/g, "&gt;")}"`
      })
    // An inline-block span is a box, so spaces around and just inside it do not show.
    const box = /inline-block/.test(node.attribs.style ?? "")
    const inner = node.children.map(write).join("")
    // Our button wraps its label in empty spans that hold only Outlook comments.
    if (node.name === "span" && !attrs.length && !inner.trim()) return ""
    return `<${node.name}${attrs.join("")}>${box ? inner.trim() : inner}</${node.name}>`
  }
  return nodes.map(write).join("").replace(TIGHT_TAG, "$1").trim()
}

const px = (value: string | undefined): number | undefined => (value && /^\d+(px)?$/.test(value) ? Number.parseInt(value, 10) : undefined)
const only = <T,>(list: T[]): T | undefined => (list.length === 1 ? list[0] : undefined)
/** The cells of a one-row layout table. */
const layoutCells = (table: Element): Element[] => {
  const body = only(kids(table))
  const row = body && only(kids(body))
  return row ? kids(row).filter((cell) => cell.name === "td") : []
}

export function ownReader(theme: Theme, { make, inline, convert }: Tools) {
  const render = (block: Block) => normal(parseDocument(renderToStaticMarkup(<Blocks blocks={[block]} theme={theme} />)).children)

  /** Only the props that differ from the theme, as the editor saves them. */
  const colours = (style: Record<string, string>, pairs: [prop: string, value: string | undefined, usual: string][]): Block["props"] => {
    const props: Block["props"] = {}
    for (const [prop, value, usual] of pairs) if (value && HEX.test(value) && value.toLowerCase() !== usual.toLowerCase()) props[prop] = value
    const align = style["text-align"]
    if (align === "center" || align === "right") props.textAlignment = align
    return props
  }
  const textProps = (el: Element) => {
    const style = styleOf(el)
    return colours(style, [["textColor", style.color, theme.text]])
  }
  const text = (type: Block["type"], el: Element, props: Block["props"] = {}): Block[] => {
    const content = inline(el.children)
    return content ? [make(type, { ...textProps(el), ...props }, content)] : []
  }

  const paragraph = (el: Element): Block[] => {
    const links = DomUtils.getElementsByTagName("a", el.children)
    const social: Block["props"] = { ...textProps(el) }
    for (const link of links) {
      const network = Object.entries(SOCIAL_NETWORKS).find(([, label]) => label === DomUtils.textContent(link).trim())
      if (network) social[network[0]] = link.attribs.href ?? ""
    }
    return [...Object.keys(FOOTER_LAYOUTS).map((layout) => make("footer", { fields: true, layout })), ...(links.length ? [make("social", social)] : []), ...text("paragraph", el)]
  }

  const list = (el: Element): Block[] | null => {
    const out: Block[] = []
    for (const item of kids(el)) {
      if (item.name !== "li") return null
      const isList = (node: ChildNode): node is Element => isTag(node) && (node.name === "ul" || node.name === "ol")
      const content = inline(item.children.filter((node) => !isList(node)))
      const children = item.children.filter(isList).map(list)
      if (!content || children.includes(null)) return null
      out.push(make(el.name === "ul" ? "bulletListItem" : "numberedListItem", textProps(item), content, children.flatMap((inner) => inner ?? [])))
    }
    return out
  }

  const picture = (cell: Element): Block[] => {
    const first = only(solid(cell.children))
    if (!first || !isTag(first)) return []
    const image = first.name === "a" ? only(solid(first.children)) : first
    if (!image || !isTag(image) || image.name !== "img") return []
    const props: Block["props"] = { src: image.attribs.src ?? "", alt: image.attribs.alt ?? "" }
    const width = px(image.attribs.width)
    const radius = px(styleOf(image)["border-radius"])
    if (width) props.width = width
    if (radius) props.radius = radius
    if (first !== image) props.href = first.attribs.href ?? ""
    return [make("picture", props)]
  }

  const button = (table: Element, cell: Element): Block[] => {
    const box = only(solid(cell.children))
    if (!box || !isTag(box) || (box.name !== "a" && box.name !== "span")) return []
    const label = box.name === "a" ? kids(box).find((span) => styleOf(span).display === "inline-block") : box
    const content = label && inline(label.children)
    if (!content) return []
    const style = styleOf(box)
    const props = colours(styleOf(table), [["background", style.background, theme.button.background], ["color", style.color, theme.button.color]])
    const radius = px(style["border-radius"])
    if (radius !== undefined && radius !== theme.button.radius) props.radius = radius
    if (box.name === "a") props.href = box.attribs.href ?? ""
    return [make("button", props, content)]
  }

  const dataTable = (el: Element): Block[] => {
    const rows = kids(el).flatMap(kids)
    const cells = rows.map((row) => kids(row).map((cell) => inline(cell.children)))
    if (!rows.length || cells.some((row) => row.includes(null))) return []
    const heads = rows.map((row) => kids(row).map((cell) => cell.name === "th"))
    const headerRows = heads.findIndex((row) => !row.every(Boolean))
    const below = headerRows < 0 ? [] : heads.slice(headerRows)
    const headerCols = below.length ? Math.min(...below.map((row) => row.findIndex((head) => !head)).map((n) => Math.max(n, 0))) : 0
    const block = make("table")
    block.content = { type: "tableContent", columnWidths: heads[0]!.map(() => null), headerRows: headerRows < 0 ? rows.length : headerRows, headerCols, rows: cells.map((row) => ({ cells: row })) } as unknown as Block["content"]
    return [block]
  }

  /** Compares a layout without its contents, which are read and checked on their own. */
  const layout = (el: Element, cells: Element[], block: Block, contents: ChildNode[][]): Block[] | null => {
    const empty = { ...block, children: block.children.map((child) => ({ ...child, children: [] })) }
    const held = cells.map((cell) => cell.children)
    for (const cell of cells) cell.children = []
    const same = normal([el]) === render(empty)
    cells.forEach((cell, i) => (cell.children = held[i]!))
    if (!same) return null
    if (block.type === "section") block.children = convert(contents[0]!)
    else block.children.forEach((column, i) => (column.children = convert(contents[i]!)))
    return [block]
  }

  const layoutTable = (el: Element): Block[] | null => {
    const cells = layoutCells(el)
    const first = cells[0]
    if (!first) return null
    const contents = cells.map((cell) => cell.children)
    if (first.attribs.class === STACK_CLASS) {
      const gap = px(styleOf(cells[1] ?? first)["padding-left"])
      const columns = cells.map((cell) => make("column", { width: Number.parseFloat(styleOf(cell).width ?? "") || 50 }))
      return layout(el, cells, make("columnList", gap === undefined ? {} : { gap }, undefined, columns), contents)
    }
    const whole = checked(el, [...picture(first), ...button(el, first)])
    if (whole) return whole
    const style = styleOf(el)
    const props = colours({}, [["background", style.background, theme.body]])
    const padding = px(styleOf(first).padding)
    const radius = px(style["border-radius"])
    return layout(el, [first], make("section", { ...props, ...(padding === undefined ? {} : { padding }), ...(radius ? { radius } : {}) }), contents)
  }

  const checked = (el: Element, candidates: Block[]): Block[] | null => {
    const source = normal([el])
    const match = candidates.find((block) => render(block) === source)
    return match ? [match] : null
  }

  return (el: Element): Block[] | null => {
    switch (el.name) {
      case "p":
        return checked(el, paragraph(el))
      case "h1":
      case "h2":
      case "h3":
        return checked(el, text("heading", el, { level: Number(el.name[1]) }))
      case "blockquote":
        return checked(el, text("quote", el))
      case "hr":
        return checked(el, [make("divider")])
      case "ul":
      case "ol": {
        const items = list(el)
        if (!items?.length) return null
        const html = normal(parseDocument(renderToStaticMarkup(<Blocks blocks={items} theme={theme} />)).children)
        return html === normal([el]) ? items : null
      }
      case "table":
        return el.attribs.role === "presentation" ? layoutTable(el) : checked(el, dataTable(el))
      default:
        return null
    }
  }
}

/** The theme and body of an email our renderer wrote, or null for any other HTML. */
export function ownEmail(body: Element | undefined, head: Element | undefined, theme: Theme): { theme: Theme; rules: ChildNode[]; roots: ChildNode[] } | null {
  const container = body && DomUtils.findOne((el) => el.name === "table" && (el.attribs.class ?? "").split(/\s+/).includes(EMAIL_CLASS), body.children)
  const cell = container && layoutCells(container)[0]
  const outer = container && (container.parent as Element | null)
  if (!body || !container || !cell || !outer) return null

  // Whatever someone added around the email stays, in the same order.
  const before: ChildNode[] = []
  const after: ChildNode[] = []
  for (let el: Element = container; el !== body; el = el.parent as Element) {
    const siblings = el.parent!.children
    const at = siblings.indexOf(el)
    before.unshift(...solid(siblings.slice(0, at)))
    after.push(...solid(siblings.slice(at + 1)))
  }

  const text = styleOf(outer)
  const box = styleOf(container)
  const inner = [...cell.children]
  const first = solid(inner)[0]
  const logo = first && isTag(first) && first.name === "img" && first.attribs.height === "40" ? first : undefined
  if (logo) inner.splice(inner.indexOf(logo), 1)
  const { logo: _logo, ...rest } = theme
  const read = { ...rest, ...(logo ? { logo: logo.attribs.src } : {}) }
  const found = { page: text.background, text: text.color, font: text["font-family"], body: box.background, width: px(box["max-width"]) }
  const parsed = themeSchema.safeParse({ ...read, ...Object.fromEntries(Object.entries(found).filter(([, value]) => value !== undefined)) })

  const squash = (css: string) => css.replace(/\s+/g, "").replace(/;}/g, "}")
  const rules = (head?.children ?? []).filter((node) => isTag(node) && node.name === "style" && squash(DomUtils.textContent(node)) !== squash(STACK_CSS))
  return { theme: parsed.success ? parsed.data : theme, rules, roots: [...before, ...inner, ...after] }
}

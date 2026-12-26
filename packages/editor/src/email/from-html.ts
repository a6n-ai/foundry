import { type ChildNode, Comment, type Element, isComment, isTag, isText } from "domhandler"
import { DomUtils, parseDocument } from "htmlparser2"
import { type Block, CONTENT_VERSION, type EditorContent, type Inline } from "../content"
import { defaultTheme, type Theme } from "../theme"
import { parseTokens } from "../variables"
import { linkProblem } from "../validate"
import { ownEmail, ownReader, styleOf } from "./own-html"

export type ImportResult = { content: EditorContent; unsupported: { tag: string; count: number }[] }
type Leaf = Exclude<Inline, { type: "link" }>
type Styles = Record<string, boolean | string>

const MAX_DEPTH = 200
const MARKS: Record<string, string> = { b: "bold", strong: "bold", i: "italic", em: "italic", u: "underline", s: "strike", del: "strike", strike: "strike", code: "code" }
const INLINE = new Set([...Object.keys(MARKS), "a", "br", "span"])
// Attributes a block can hold or an email does not need. Any other attribute keeps its element as HTML.
const KEPT_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel"]),
  img: new Set(["src", "alt", "width", "height"]),
}
const HEX = /^#[0-9a-f]{6}$/i

const plain = (el: Element) => Object.keys(el.attribs).every((name) => KEPT_ATTRS[el.name]?.has(name))
const blank = (node: ChildNode) => (isText(node) ? !/[^ \t\r\n\f]/.test(node.data) : isComment(node) && !node.data.startsWith("[if"))
const outer = (node: ChildNode) => DomUtils.getOuterHTML(node, { encodeEntities: "utf8" })

/** Every node with its depth, without recursion so hostile nesting cannot exhaust the stack. */
function* walk(roots: ChildNode[]): Generator<[ChildNode, number]> {
  const stack: [ChildNode, number][] = roots.map((node) => [node, 1])
  while (stack.length) {
    const entry = stack.pop()!
    yield entry
    if ("children" in entry[0]) for (const child of entry[0].children) stack.push([child, entry[1] + 1])
  }
}

function leaves(source: string, styles: Styles): Leaf[] {
  const out: Leaf[] = []
  let at = 0
  for (const t of parseTokens(source)) {
    if (t.start > at) out.push({ type: "text", text: source.slice(at, t.start), styles })
    out.push({ type: "variable", props: { name: t.name, fallback: t.fallback ?? "" } })
    at = t.end
  }
  if (at < source.length) out.push({ type: "text", text: source.slice(at), styles })
  return out
}

/** The nodes as inline content, or null when something in them has no inline form. */
function toInline(nodes: ChildNode[], styles: Styles = {}, own = false): Inline[] | null {
  const out: Inline[] = []
  for (const node of nodes) {
    if (isText(node)) out.push(...leaves(node.data.replace(/[ \t\r\n\f]+/g, " "), styles))
    else if (blank(node)) continue
    else if (!isTag(node) || !INLINE.has(node.name) || !(own || plain(node))) return null
    else if (node.name === "br") out.push({ type: "text", text: "\n", styles })
    else {
      const mark = MARKS[node.name]
      const color = own && node.name === "span" ? styleOf(node).color : undefined
      const inner = toInline(node.children, { ...styles, ...(mark ? { [mark]: true } : {}), ...(color ? { textColor: color } : {}) }, own)
      if (!inner) return null
      const href = node.name === "a" ? node.attribs.href : undefined
      if (href === undefined) out.push(...inner)
      else if (inner.some((item) => item.type === "link")) return null
      else out.push({ type: "link", href, content: inner as Leaf[] })
    }
  }
  return out
}

const isBreak = (item: Inline | undefined) => item?.type === "text" && item.text === "\n"

/** Drops the whitespace a browser would not show at the edges of a line. */
function trimInline(items: Inline[]): Inline[] {
  const out = items.map((item) => (item.type === "text" ? { ...item } : item))
  out.forEach((item, i) => {
    if (item.type !== "text" || isBreak(item)) return
    if (i === 0 || isBreak(out[i - 1])) item.text = item.text.replace(/^ +/, "")
    if (i === out.length - 1 || isBreak(out[i + 1])) item.text = item.text.replace(/ +$/, "")
  })
  return out.filter((item) => item.type !== "text" || item.text !== "")
}

/** `theme` is the one the email uses. The HTML does not say which colours came from it. */
export function fromHtml(html: string, theme: Theme = defaultTheme): ImportResult {
  const counts = new Map<string, number>()
  const report = (tag: string) => counts.set(tag, (counts.get(tag) ?? 0) + 1)
  const doc = parseDocument(html)

  const scripts: Element[] = []
  for (const [node, depth] of walk(doc.children)) {
    if (depth > MAX_DEPTH) {
      const content: EditorContent = { v: CONTENT_VERSION, surface: "email", mode: "code", theme, source: html }
      return { content, unsupported: [{ tag: "deep nesting", count: 1 }] }
    }
    if (!isTag(node)) continue
    if (node.name === "script") scripts.push(node)
    for (const [name, value] of Object.entries(node.attribs)) {
      const handler = name.startsWith("on")
      // Browsers ignore control characters and spaces inside a scheme.
      if (!handler && !/^(javascript|vbscript):/i.test(value.replace(/[\u0000-\u0020]/g, ""))) continue
      delete node.attribs[name]
      report(handler ? name : "script link")
    }
  }
  for (const script of scripts) {
    DomUtils.removeElement(script)
    report("script")
  }

  let readOwn: ReturnType<typeof ownReader> | null = null
  let ids = 0
  const make = (type: Block["type"], props: Block["props"] = {}, content?: Inline[], children: Block[] = []): Block => ({
    id: `import-${++ids}`,
    type,
    props,
    ...(content ? { content } : {}),
    children,
  })

  const picture = (node: ChildNode): Block | null => {
    if (!isTag(node) || !plain(node)) return null
    if (node.name === "a") {
      const inner = node.children.filter((child) => !blank(child))
      const image = inner.length === 1 && isTag(inner[0]!) && inner[0].name === "img" ? picture(inner[0]) : null
      if (image && node.attribs.href) image.props.href = node.attribs.href
      return image
    }
    if (node.name !== "img" || linkProblem(node.attribs.src ?? "")) return null
    const width = Number(node.attribs.width)
    return make("picture", { src: node.attribs.src!, alt: node.attribs.alt ?? "", ...(Number.isInteger(width) && width > 0 ? { width } : {}) })
  }

  const listItems = (list: Element): Block[] | null => {
    const type = list.name === "ul" ? "bulletListItem" : "numberedListItem"
    const out: Block[] = []
    for (const item of list.children) {
      if (blank(item)) continue
      if (!isTag(item) || item.name !== "li" || !plain(item)) return null
      const isList = (n: ChildNode): n is Element => isTag(n) && (n.name === "ul" || n.name === "ol")
      const lists = item.children.filter(isList)
      let own = item.children.filter((n) => !isList(n) && !blank(n))
      if (own.length === 1 && isTag(own[0]!) && own[0].name === "p" && plain(own[0])) own = own[0].children
      const content = toInline(own)
      if (!content || !lists.every(plain)) return null
      const block = make(type, {}, trimInline(content))
      for (const nested of lists) {
        const children = listItems(nested)
        if (!children) return null
        block.children.push(...children)
      }
      out.push(block)
    }
    return out
  }

  const textBlock = (type: Block["type"], nodes: ChildNode[], props: Block["props"] = {}): Block | null => {
    const solid = nodes.filter((node) => !blank(node))
    if (type === "paragraph" && solid.length === 1) {
      const image = picture(solid[0]!)
      if (image) return image
    }
    const inline = toInline(nodes)
    if (!inline) return null
    const content = trimInline(inline)
    const only = content.length === 1 ? content[0]! : null
    if (type === "paragraph" && only?.type === "variable" && only.props.name === "footer") return make("footer")
    return make(type, props, content)
  }

  /** The blocks one element becomes, or null to keep it as HTML. */
  const element = (el: Element): Block[] | null => {
    const known = readOwn?.(el)
    if (known) return known
    if (!plain(el)) return null
    const one = (block: Block | null) => block && [block]
    switch (el.name) {
      case "p":
        return one(textBlock("paragraph", el.children))
      case "h1":
      case "h2":
      case "h3":
        return one(textBlock("heading", el.children, { level: Number(el.name[1]) }))
      case "hr":
        return [make("divider")]
      case "img":
        return one(picture(el))
      case "ul":
      case "ol":
        return listItems(el)
      case "blockquote": {
        const inner = el.children.filter((node) => !blank(node))
        const paragraphs = inner.every((node) => isTag(node) && node.name === "p" && plain(node)) ? (inner as Element[]).map((p) => p.children) : [el.children]
        const quotes = paragraphs.map((nodes) => textBlock("quote", nodes))
        return quotes.every((quote) => quote !== null) ? quotes : null
      }
      case "div":
        return convert(el.children)
      default:
        return null
    }
  }

  function convert(nodes: ChildNode[]): Block[] {
    const out: Block[] = []
    let run: ChildNode[] = []
    const raw = (list: ChildNode[]) => {
      const code = list.map(outer).join("")
      const last = out.at(-1)
      if (last?.type === "html") last.props.code = `${last.props.code}${code}`
      else out.push(make("html", { code }))
    }
    const flush = () => {
      const pending = run
      run = []
      if (pending.every(blank)) return
      const block = textBlock("paragraph", pending)
      if (block) return void out.push(block)
      for (const node of pending) if (isTag(node) && !(INLINE.has(node.name) && plain(node))) report(node.name)
      raw(pending)
    }
    for (const node of nodes) {
      if (isText(node) || (isTag(node) && INLINE.has(node.name)) || (isComment(node) && blank(node))) {
        run.push(node)
        continue
      }
      flush()
      const blocks = isTag(node) ? element(node) : null
      if (blocks) out.push(...blocks)
      else if (isTag(node) || node instanceof Comment) {
        report(isTag(node) ? node.name : "comment")
        raw([node])
      }
    }
    flush()
    return out
  }

  const result = (used: Theme, blocks: Block[]): ImportResult => ({
    content: { v: CONTENT_VERSION, surface: "email", mode: "visual", theme: used, blocks },
    unsupported: [...counts].map(([tag, count]) => ({ tag, count })),
  })
  const tags = (name: string) => DomUtils.getElementsByTagName(name, doc.children, true, 1)[0]
  const head = tags("head")
  const body = tags("body")
  const own = ownEmail(body, head, theme)
  if (own) {
    readOwn = ownReader(own.theme, { make, convert, inline: (nodes) => { const items = toInline(nodes, {}, true); return items && trimInline(items) } })
    return result(own.theme, convert([...own.rules, ...own.roots]))
  }
  const read: Theme = { ...theme }
  if (body) {
    for (const rule of (body.attribs.style ?? "").split(";")) {
      const [name, value = ""] = rule.split(":").map((part) => part.trim())
      if ((name === "background" || name === "background-color") && HEX.test(value)) read.page = value
      else if (name === "color" && HEX.test(value)) read.text = value
      else if (name && name !== "margin" && name !== "padding") report("body style")
    }
  }
  const rules = head ? head.children.filter((node) => isTag(node) && node.name === "style") : []
  const html5 = tags("html")
  const roots = body ? body.children : (html5?.children ?? doc.children).filter((node) => node !== head && !(node.type === "directive"))
  const blocks = convert([...rules, ...roots])

  return result(read, blocks)
}

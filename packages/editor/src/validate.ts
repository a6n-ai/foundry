import type { Block, EditorContent, Inline } from "./content"
import { parseTokens, type Variable } from "./variables"

export type Problem = {
  level: "error" | "warning"
  code: "unknown_variable" | "missing_fallback" | "empty_link" | "bad_link" | "missing_alt" | "too_big"
  blockId?: string
  detail?: string
}

// Gmail cuts off a message past this size.
export const HTML_WARN_BYTES = 102 * 1024
// Filled in by the sender for every recipient, so they never need a fallback.
const SYSTEM = new Set(["unsubscribe_url", "postal_address", "footer"])

/** A link an email may carry: web, mail, phone, or a variable that holds one. */
export function linkProblem(href: string): "empty_link" | "bad_link" | null {
  const value = href.trim()
  if (!value) return "empty_link"
  if (/^(https?:\/\/|mailto:|tel:)\S/i.test(value)) return null
  return parseTokens(value)[0]?.start === 0 ? null : "bad_link"
}

const inlinesOf = (block: Block): Inline[] => {
  if (!block.content) return []
  if (Array.isArray(block.content)) return block.content
  return block.content.rows.flatMap((row) => row.cells.flatMap((cell) => (Array.isArray(cell) ? cell : cell.content)))
}

export function validate(content: EditorContent, variables: Variable[]): Problem[] {
  // A page is served as it is, so nothing fills the sender's own fields there.
  const system = content.surface === "page" ? new Set<string>() : SYSTEM
  const known = new Set([...variables.map((v) => v.name), ...system])
  const problems: Problem[] = []

  const checkVariable = (name: string, fallback: string | undefined, at: { blockId?: string }) => {
    if (!known.has(name)) problems.push({ level: "error", code: "unknown_variable", ...at, detail: name })
    else if (!fallback && !system.has(name)) problems.push({ level: "warning", code: "missing_fallback", ...at, detail: name })
  }
  const checkText = (source: string, at: { blockId?: string }) => {
    for (const t of parseTokens(source)) checkVariable(t.name, t.fallback, at)
  }
  const checkLink = (href: string, at: { blockId?: string }) => {
    const code = linkProblem(href)
    if (code) problems.push({ level: code === "bad_link" ? "error" : "warning", code, ...at })
    checkText(href, at)
  }
  const checkInline = (items: Inline[], at: { blockId?: string }) => {
    for (const item of items) {
      if (item.type === "text") checkText(item.text, at)
      else if (item.type === "variable") checkVariable(item.props.name, item.props.fallback, at)
      else {
        checkLink(item.href, at)
        checkInline(item.content, at)
      }
    }
  }
  const checkBlock = (block: Block) => {
    const at = { blockId: block.id }
    if (block.type === "button") checkLink(String(block.props.href ?? ""), at)
    if (block.type === "html") checkText(String(block.props.code ?? ""), at)
    if (block.type === "picture") {
      if (!String(block.props.alt ?? "").trim()) problems.push({ level: "warning", code: "missing_alt", ...at })
      if (block.props.href) checkLink(String(block.props.href), at)
    }
    checkInline(inlinesOf(block), at)
    block.children.forEach(checkBlock)
  }

  if (content.mode === "visual") content.blocks.forEach(checkBlock)
  else {
    checkText(content.source, {})
    if (new TextEncoder().encode(content.source).byteLength > HTML_WARN_BYTES) problems.push({ level: "warning", code: "too_big" })
  }
  return problems
}

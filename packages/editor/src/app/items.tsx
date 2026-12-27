import { Code2, Columns2, Columns3, Columns4, Heading1, Heading2, Heading3, Image, List, ListOrdered, MailX, Minus, Quote, RectangleHorizontal, Share2, SquareDashed, Table, Type } from "lucide-react"
import type { ReactNode } from "react"
import { PAGE_BLOCKS, type Surface } from "../content"
import type { Variable } from "../variables"
import type { EmailEditor, EmailPartialBlock } from "./schema"

export type InsertItem = { title: string; group: "Writing" | "Media" | "Components"; aliases: string[]; icon: ReactNode; block: () => EmailPartialBlock }

const columns = (count: number): EmailPartialBlock => ({
  type: "columnList",
  children: Array.from({ length: count }, () => ({ type: "column" as const, props: { width: Math.round(100 / count) }, children: [{ type: "paragraph" as const }] })),
})

const icon = "size-4"
export const INSERT_ITEMS: InsertItem[] = [
  { title: "Text", group: "Writing", aliases: ["paragraph"], icon: <Type className={icon} />, block: () => ({ type: "paragraph" }) },
  { title: "Title", group: "Writing", aliases: ["h1", "heading"], icon: <Heading1 className={icon} />, block: () => ({ type: "heading", props: { level: 1 } }) },
  { title: "Subtitle", group: "Writing", aliases: ["h2", "heading"], icon: <Heading2 className={icon} />, block: () => ({ type: "heading", props: { level: 2 } }) },
  { title: "Heading", group: "Writing", aliases: ["h3"], icon: <Heading3 className={icon} />, block: () => ({ type: "heading", props: { level: 3 } }) },
  { title: "Bullet list", group: "Writing", aliases: ["ul"], icon: <List className={icon} />, block: () => ({ type: "bulletListItem" }) },
  { title: "Numbered list", group: "Writing", aliases: ["ol"], icon: <ListOrdered className={icon} />, block: () => ({ type: "numberedListItem" }) },
  { title: "Quote", group: "Writing", aliases: ["blockquote"], icon: <Quote className={icon} />, block: () => ({ type: "quote" }) },
  { title: "Image", group: "Media", aliases: ["picture", "photo", "logo"], icon: <Image className={icon} />, block: () => ({ type: "picture" }) },
  { title: "Button", group: "Components", aliases: ["link", "cta"], icon: <RectangleHorizontal className={icon} />, block: () => ({ type: "button", content: "Button" }) },
  { title: "Divider", group: "Components", aliases: ["line", "hr"], icon: <Minus className={icon} />, block: () => ({ type: "divider" }) },
  { title: "Section", group: "Components", aliases: ["box", "background"], icon: <SquareDashed className={icon} />, block: () => ({ type: "section", children: [{ type: "paragraph" }] }) },
  { title: "2 columns", group: "Components", aliases: ["layout"], icon: <Columns2 className={icon} />, block: () => columns(2) },
  { title: "3 columns", group: "Components", aliases: ["layout"], icon: <Columns3 className={icon} />, block: () => columns(3) },
  { title: "4 columns", group: "Components", aliases: ["layout"], icon: <Columns4 className={icon} />, block: () => columns(4) },
  { title: "Table", group: "Components", aliases: ["grid"], icon: <Table className={icon} />, block: () => ({ type: "table", content: { type: "tableContent", rows: [{ cells: ["", ""] }, { cells: ["", ""] }] } }) },
  { title: "Social links", group: "Components", aliases: ["instagram", "facebook"], icon: <Share2 className={icon} />, block: () => ({ type: "social" }) },
  { title: "Unsubscribe", group: "Components", aliases: ["address", "footer"], icon: <MailX className={icon} />, block: () => ({ type: "footer" }) },
  { title: "HTML", group: "Components", aliases: ["code", "embed"], icon: <Code2 className={icon} />, block: () => ({ type: "html" }) },
]

const PAGE_ITEMS = INSERT_ITEMS.filter((item) => (PAGE_BLOCKS as readonly unknown[]).includes(item.block().type))
export const itemsFor = (surface: Surface): InsertItem[] => (surface === "page" ? PAGE_ITEMS : INSERT_ITEMS)

const isEmptyText = (block: { type: string; content?: unknown }) => block.type === "paragraph" && Array.isArray(block.content) && block.content.length === 0

/** Adds the block at the cursor, taking the place of an empty line, and puts the cursor where typing should continue. */
export function insertBlock(editor: EmailEditor, block: EmailPartialBlock): void {
  const current = editor.getTextCursorPosition().block
  // Columns and sections cannot nest in themselves, so those go after the outermost block instead.
  const nested = block.type === "columnList" || block.type === "section"
  let target = current
  if (nested) for (let parent = editor.getParentBlock(target); parent; parent = editor.getParentBlock(target)) target = parent as typeof current
  const inserted =
    isEmptyText(target) ? editor.replaceBlocks([target], [block]).insertedBlocks[0] : editor.insertBlocks([block], target, "after")[0]
  if (!inserted) return
  let focus = inserted
  while (focus.children[0]) focus = focus.children[0] as typeof inserted
  editor.setTextCursorPosition(focus, "end")
  editor.focus()
}

export function insertVariable(editor: EmailEditor, variable: Variable): void {
  editor.insertInlineContent([{ type: "variable", props: { name: variable.name, fallback: "" } }], { updateSelection: true })
  editor.focus()
}

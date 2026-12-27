import { z } from "zod"
import { themeSchema } from "./theme"

export const CONTENT_VERSION = 1
export const CONTENT_MAX_BYTES = 500 * 1024

export const EMAIL_BLOCKS = [
  "paragraph", "heading", "bulletListItem", "numberedListItem", "quote", "divider", "table",
  "picture", "button", "section", "columnList", "column", "social", "footer", "html",
] as const
export type EmailBlockType = (typeof EMAIL_BLOCKS)[number]
/** A web page the app serves itself. No HTML of its own, because it runs on the app's address. */
export const PAGE_BLOCKS = [
  "paragraph", "heading", "bulletListItem", "numberedListItem", "quote", "divider",
  "picture", "button", "section", "columnList", "column", "preferences",
] as const
export type BlockType = EmailBlockType | (typeof PAGE_BLOCKS)[number]

const props = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))

const text = z.object({ type: z.literal("text"), text: z.string(), styles: props })
const variable = z.object({ type: z.literal("variable"), props: z.object({ name: z.string(), fallback: z.string() }) })
const link = z.object({ type: z.literal("link"), href: z.string(), content: z.array(z.union([text, variable])) })
const inline = z.array(z.union([text, variable, link]))
export type Inline = z.infer<typeof inline>[number]

const cell = z.union([inline, z.object({ type: z.literal("tableCell"), props, content: inline })])
const tableContent = z.object({
  type: z.literal("tableContent"),
  columnWidths: z.array(z.number().nullish()),
  headerRows: z.int().optional(),
  headerCols: z.int().optional(),
  rows: z.array(z.object({ cells: z.array(cell) })),
})
export type TableContent = z.infer<typeof tableContent>

export type Block = {
  id: string
  type: BlockType
  props: Record<string, string | number | boolean>
  content?: Inline[] | TableContent
  children: Block[]
}
const blockOf = (types: readonly BlockType[]): z.ZodType<Block> => {
  const block: z.ZodType<Block> = z.lazy(() =>
    z.object({
      id: z.string(),
      type: z.enum(types),
      props,
      content: z.union([inline, tableContent]).optional(),
      children: z.array(block),
    }),
  )
  return block
}

const base = { v: z.literal(CONTENT_VERSION), theme: themeSchema }
const visual = { ...base, mode: z.literal("visual") }
const contentSchema = z.union([
  z.object({ ...visual, surface: z.literal("email"), blocks: z.array(blockOf(EMAIL_BLOCKS)) }),
  z.object({ ...base, surface: z.literal("email"), mode: z.literal("code"), source: z.string() }),
  z.object({ ...visual, surface: z.literal("page"), blocks: z.array(blockOf(PAGE_BLOCKS)) }),
])
export type EditorContent = z.infer<typeof contentSchema>
export type Surface = EditorContent["surface"]

export type ParseResult =
  | { ok: true; content: EditorContent }
  | { ok: false; reason: "newer" | "invalid" | "too_large" }

export function parseContent(input: unknown): ParseResult {
  const version = (input as { v?: unknown } | null | undefined)?.v
  if (typeof version === "number" && version > CONTENT_VERSION) return { ok: false, reason: "newer" }
  const parsed = contentSchema.safeParse(input)
  if (!parsed.success) return { ok: false, reason: "invalid" }
  const bytes = new TextEncoder().encode(JSON.stringify(parsed.data)).byteLength
  return bytes > CONTENT_MAX_BYTES ? { ok: false, reason: "too_large" } : { ok: true, content: parsed.data }
}

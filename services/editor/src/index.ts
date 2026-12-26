import { WorkerEntrypoint } from "cloudflare:workers"
import { type EditorContent, parseContent } from "@foundry/editor/content"
import { fromHtml } from "@foundry/editor/email/from-html"
import { renderEmail } from "@foundry/editor/email/render"
import { EDITOR_PATH, type EditorBinding } from "@foundry/editor/server"
import { validate } from "@foundry/editor/validate"
import type { Variable } from "@foundry/editor/variables"
import { withEditorHeaders } from "./headers"

type Env = { ASSETS: Fetcher }

const checked = (input: unknown): EditorContent => {
  const parsed = parseContent(input)
  if (!parsed.ok) throw new Error(`editor content refused: ${parsed.reason}`)
  return parsed.content
}

/** Reached only through service bindings. Holds no data and logs no content. */
export default class Editor extends WorkerEntrypoint<Env> implements EditorBinding {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    if (!url.pathname.startsWith(EDITOR_PATH)) return new Response("Not found", { status: 404 })
    return withEditorHeaders(url.pathname, await this.env.ASSETS.fetch(request))
  }
  async render(content: EditorContent) {
    return renderEmail(checked(content))
  }
  async validate(content: EditorContent, variables: Variable[]) {
    return validate(checked(content), variables)
  }
  async parse(content: unknown) {
    return parseContent(content)
  }
  async fromHtml(html: string) {
    return fromHtml(html)
  }
}

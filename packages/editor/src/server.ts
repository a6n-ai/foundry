import type { EditorContent, ParseResult } from "./content"
import type { ImportResult } from "./email/from-html"
import type { RenderedEmail } from "./email/render"
import type { Problem } from "./validate"
import type { Variable } from "./variables"

export const EDITOR_PATH = "/_editor/v1/"

/** The editor Worker as an app sees it through its service binding. */
export interface EditorBinding {
  fetch(request: Request): Promise<Response>
  render(content: EditorContent): Promise<RenderedEmail>
  validate(content: EditorContent, variables: Variable[]): Promise<Problem[]>
  parse(content: unknown): Promise<ParseResult>
  fromHtml(html: string): Promise<ImportResult>
}

/**
 * Serves the editor's page and files from the app's own origin. Returns null for every other path.
 * Only static files pass through here, so the visitor's session never leaves the app.
 */
export function forwardEditor(request: Request, editor: Pick<EditorBinding, "fetch">): Promise<Response> | null {
  const url = new URL(request.url)
  if (!url.pathname.startsWith(EDITOR_PATH)) return null
  if (request.method !== "GET" && request.method !== "HEAD") {
    return Promise.resolve(new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } }))
  }
  const headers = new Headers()
  for (const name of ["accept", "accept-encoding", "if-none-match"]) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  return (async () => {
    try {
      return await editor.fetch(new Request(url, { method: request.method, headers }))
    } catch (error) {
      console.error("editor worker unreachable", error)
      return new Response("The editor is not available right now.", { status: 503, headers: { "cache-control": "no-store" } })
    }
  })()
}

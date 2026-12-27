import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const SKIP = new Set(["node_modules", "dist", ".output", ".wrangler", ".tanstack", "e2e"])

// An element whose only content is an error variable: <p className="text-destructive">{error}</p>.
const INLINE = /<(\w+)((?:[^<>]|=>)*)>\s*\{\s*(?:\w*[eE]rror|err)\s*\}\s*<\/\1>/g

export function inlineErrorsIn(source: string): number[] {
  const lines: number[] = []
  for (const match of source.matchAll(INLINE)) {
    // A field's own note has an id, which its input names in aria-describedby.
    if (/\sid=/.test(match[2]!)) continue
    lines.push(source.slice(0, match.index).split("\n").length)
  }
  return lines
}

/**
 * Finds errors drawn into the page, as `path:line`. Every error is a toast (`showError`); only a field's note, with an id, stays inline.
 * Each app has a test that expects none.
 */
export function findInlineErrors(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : findInlineErrors(path)
    if (!entry.name.endsWith(".tsx") || /\.(test|spec)\./.test(entry.name)) return []
    return inlineErrorsIn(readFileSync(path, "utf8")).map((line) => `${path}:${line}`)
  })
}

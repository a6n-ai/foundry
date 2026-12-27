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
 * Each app has a test that expects none. It takes sources, not a folder, because some tests run where there is no file system:
 * `findInlineErrors(import.meta.glob("../src/**\/*.tsx", { query: "?raw", import: "default", eager: true }))`
 */
export function findInlineErrors(sources: Record<string, string>): string[] {
  return Object.entries(sources).flatMap(([path, source]) => (/\.(test|spec)\./.test(path) ? [] : inlineErrorsIn(source).map((line) => `${path}:${line}`)))
}

export type Variable = { name: string; label: string; sample: string }
export type Token = { name: string; fallback?: string; start: number; end: number }

const TOKEN = /\{\{\s*([a-z0-9_.]+)\s*(?:\|([^{}|]*))?\}\}/g

export function parseTokens(source: string): Token[] {
  return [...source.matchAll(TOKEN)].map((m) => {
    const fallback = m[2]?.trim()
    return { name: m[1]!, ...(fallback ? { fallback } : {}), start: m.index, end: m.index + m[0].length }
  })
}

export function token(name: string, fallback = ""): string {
  const safe = fallback.replace(/[{}|]/g, "").trim()
  return safe ? `{{${name}|${safe}}}` : `{{${name}}}`
}

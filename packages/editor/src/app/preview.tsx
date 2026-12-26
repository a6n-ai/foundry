import { parseTokens, type Variable } from "../variables"

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }
const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ESCAPES[c]!)

/** The email as one sample person would see it. Unknown variables stay visible, so a mistake is easy to spot. */
export function fillSamples(html: string, variables: Variable[]): string {
  const samples = new Map(variables.map((variable) => [variable.name, variable.sample]))
  let out = ""
  let at = 0
  for (const { name, fallback, start, end } of parseTokens(html)) {
    const known = samples.has(name)
    // A fallback found in HTML is already escaped by the renderer.
    out += html.slice(at, start) + (known ? escape(samples.get(name)!) || (fallback ?? "") : html.slice(start, end))
    at = end
  }
  return out + html.slice(at)
}

export function Preview({ html, variables, width }: { html: string; variables: Variable[]; width: "desktop" | "phone" }) {
  // An empty sandbox: no scripts, no forms, no access to the app around it.
  return <iframe title="Email preview" sandbox="" srcDoc={fillSamples(html, variables)} className={width === "phone" ? "fe-preview fe-preview-phone" : "fe-preview"} />
}

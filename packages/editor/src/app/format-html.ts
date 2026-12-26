import type { Plugin } from "prettier"

/**
 * HTML laid out one element per line. "css" whitespace keeps every space a reader can see, so the email looks the same.
 * Throws when the HTML cannot be parsed.
 */
export async function formatHtml(source: string): Promise<string> {
  // Loaded on first use: most people never open the code.
  const [prettier, html, postcss] = await Promise.all([import("prettier/standalone"), import("prettier/plugins/html"), import("prettier/plugins/postcss")])
  const plugin = (module: unknown): Plugin => (module as { default?: Plugin }).default ?? (module as Plugin)
  return prettier.format(source, { parser: "html", plugins: [plugin(html), plugin(postcss)], printWidth: 100, htmlWhitespaceSensitivity: "css" })
}

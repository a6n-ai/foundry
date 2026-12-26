import { readFileSync, readdirSync } from "node:fs"
import { expect, test } from "vitest"

const roots = ["../", "../../../auth-ui/src/", "../../../design-system/src/"].map((dir) => new URL(dir, import.meta.url))
const sources = roots.flatMap((root) =>
  readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(tsx?|css)$/.test(file) && !file.includes(".test."))
    .map((file) => ({ file, text: readFileSync(new URL(file, root), "utf8") })),
)

test("shared focus rings are drawn at full strength", () => {
  expect(sources.filter(({ text }) => /ring-ring\/\d|border-ring\/\d|focus-visible:(ring|border)-destructive\/\d/.test(text)).map(({ file }) => file)).toEqual([])
})

// Faint at rest is fine; without a solid ring on focus, an invalid control shows no focus change.
test("invalid controls with a faint ring turn it solid on focus", () => {
  const missing = sources.flatMap(({ file, text }) =>
    text
      .split("\n")
      .filter((line) => /invalid[^\s"'`]*ring-destructive\/\d/.test(line))
      .filter((line) => !/invalid[^\s"'`]*focus-visible\]?:ring-destructive(?![\w/-])/.test(line))
      .map(() => file),
  )
  expect(missing).toEqual([])
})

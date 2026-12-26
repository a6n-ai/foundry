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

test("invalid-field rings are drawn at full strength", () => {
  expect(sources.filter(({ text }) => /invalid[^\s"'`]*ring-destructive\/\d/.test(text)).map(({ file }) => file)).toEqual([])
})

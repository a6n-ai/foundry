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

// An error is a red border at rest. A ring at rest would make every invalid field look focused.
test("invalid variants draw a ring only on focus", () => {
  const resting = /(invalid[^\s"'`]*|errored && "[^"]*|isInvalid && "[^"]*)[: ]ring-(\(length|[1-9])/i
  const found = sources.flatMap(({ file, text }) =>
    (text.match(/[^\s"'`]*invalid[^\s"'`]*:ring-[^\s"'`]+|(errored|isInvalid) && "[^"]*"/gi) ?? [])
      .filter((token) => !/focus-visible|data-active/.test(token) && resting.test(token))
      .map((token) => `${file}: ${token}`),
  )
  expect(found).toEqual([])
})

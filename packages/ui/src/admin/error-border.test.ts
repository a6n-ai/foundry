import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const root = join(__dirname, "..")
const sources = (readdirSync(root, { recursive: true }) as string[])
  .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
  .map((f) => [f, readFileSync(join(root, f), "utf8")] as const)

// A class that sets the border in one of these states hides the red one unless the error repeats it.
const overrides = [
  ["dark:border-input", "dark:aria-invalid:border-destructive"],
  ["data-checked:border-primary", "aria-invalid:data-checked:border-destructive"],
  ["data-indeterminate:border-primary", "aria-invalid:data-indeterminate:border-destructive"],
  ["data-pressed:border-primary/50", "aria-invalid:data-pressed:border-destructive"],
  ["dark:data-pressed:border-primary/50", "dark:aria-invalid:data-pressed:border-destructive"],
]

const has = (source: string, cls: string) => source.split(/[\s"'`]+/).includes(cls)

describe("error borders", () => {
  it("are never half strength in dark", () => {
    const weak = sources.filter(([, s]) => s.includes("aria-invalid:border-destructive/")).map(([f]) => f)
    expect(weak).toEqual([])
  })

  it("come with every error ring set through data-invalid", () => {
    const ringOnly = sources
      .filter(([, s]) => s.includes("data-invalid:ring-") && !has(s, "data-invalid:border-destructive"))
      .map(([f]) => f)
    expect(ringOnly).toEqual([])
  })

  it("survive dark, checked and pressed border classes", () => {
    const hidden = sources
      .filter(([, s]) => has(s, "aria-invalid:border-destructive"))
      .flatMap(([f, s]) => overrides.filter(([cls, fix]) => has(s, cls!) && !has(s, fix!)).map(([, fix]) => `${f}: ${fix}`))
    expect(hidden).toEqual([])
  })
})

import { describe, expect, it } from "vitest"
import { findInlineErrors, inlineErrorsIn } from "./inline-errors"

declare global {
  interface ImportMeta {
    glob(pattern: string, options: { query: "?raw"; import: "default"; eager: true }): Record<string, string>
  }
}

describe("inline errors", () => {
  it("finds an error drawn into the page", () => {
    expect(inlineErrorsIn('a\n{error ? <p role="alert" className="text-destructive">{error}</p> : null}')).toEqual([2])
    expect(inlineErrorsIn("<Notice tone='error'>\n  {saveError}\n</Notice>")).toEqual([1])
  })

  it("allows a field's own note, which has an id", () => {
    expect(inlineErrorsIn('<p id="name-error" className="text-destructive">{error}</p>')).toEqual([])
  })

  it("finds none in Foundry", () => {
    expect(findInlineErrors(import.meta.glob("../../../*/src/**/*.tsx", { query: "?raw", import: "default", eager: true }))).toEqual([])
  })
})

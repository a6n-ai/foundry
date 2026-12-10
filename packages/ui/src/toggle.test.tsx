import { describe, expect, it } from "vitest"
import { toggleVariants } from "./toggle"

describe("toggleVariants", () => {
  it("styles the pressed look from data-pressed, for toggleVariants users too", () => {
    expect(toggleVariants()).toContain("data-pressed:bg-primary/6")
    expect(toggleVariants({ variant: "outline" })).toContain("data-pressed:border-primary/50")
    expect(toggleVariants()).not.toContain("data-[state=on]")
  })
})

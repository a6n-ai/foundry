// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Separator } from "./separator"

afterEach(cleanup)

describe("admin Separator", () => {
  it("supports vertical orientation and inset frame spacing", () => {
    const { container } = render(<Separator orientation="vertical" inset />)
    const sep = container.querySelector('[data-slot="separator"]')!
    expect(sep).toHaveAttribute("data-orientation", "vertical")
    expect(sep).toHaveAttribute("data-inset", "true")
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Spinner } from "./spinner"

afterEach(cleanup)

describe("Spinner", () => {
  it("renders a status indicator with accessible label and size classes", () => {
    render(<Spinner size="lg" aria-label="Saving changes" />)
    const spinner = screen.getByRole("status", { name: "Saving changes" })
    expect(spinner).toHaveClass("size-5")
    expect(spinner.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("supports numeric size and aria-hidden", () => {
    const { container } = render(<Spinner size={22} aria-hidden="true" />)
    const spinner = container.querySelector('[data-slot="spinner"]')!
    expect(spinner).toHaveStyle({ width: "22px", height: "22px" })
    expect(screen.queryByRole("status")).toBeNull()
  })
})

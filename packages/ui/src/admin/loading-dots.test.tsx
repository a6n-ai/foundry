// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { LoadingDots } from "./loading-dots"

afterEach(cleanup)

describe("LoadingDots", () => {
  it("marks the wrapper aria-live polite and renders children alongside decorative dots", () => {
    render(
      <LoadingDots size="lg">
        <span>Saving</span>
      </LoadingDots>
    )
    const root = screen.getByText("Saving").closest('[data-slot="loading-dots"]')!
    expect(root).toHaveAttribute("aria-live", "polite")
    const dotsWrap = root.querySelector('[aria-hidden="true"]')!
    expect(dotsWrap.children).toHaveLength(3)
    expect(dotsWrap.children[0]).toHaveClass("size-1.5")
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LoadMoreButton } from "./load-more-button"

afterEach(cleanup)

describe("LoadMoreButton", () => {
  it("renders full-width button and handles click", () => {
    const onClick = vi.fn()
    render(<LoadMoreButton onClick={onClick}>Show More Results</LoadMoreButton>)
    const button = screen.getByRole("button", { name: "Show More Results" })
    expect(button).toHaveClass("w-full", "mt-4")
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("disables button with aria-busy and supports noGap and noBorderRadius", () => {
    render(
      <LoadMoreButton loading noGap noBorderRadius>
        Loading...
      </LoadMoreButton>
    )
    const button = screen.getByRole("button", { name: "Loading..." })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("aria-busy", "true")
    expect(button).toHaveClass("rounded-none")
    expect(button).not.toHaveClass("mt-4")
  })
})

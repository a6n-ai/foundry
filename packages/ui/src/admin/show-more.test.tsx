// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ShowMore } from "./show-more"

afterEach(cleanup)

describe("ShowMore", () => {
  it("toggles aria-expanded and label based on expanded prop", () => {
    const onClick = vi.fn()
    const { rerender } = render(<ShowMore expanded={false} aria-controls="items-list" onClick={onClick} />)
    const button = screen.getByRole("button", { name: "Show More" })
    expect(button).toHaveAttribute("aria-expanded", "false")
    expect(button).toHaveAttribute("aria-controls", "items-list")
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(<ShowMore expanded aria-controls="items-list" onClick={onClick} />)
    expect(screen.getByRole("button", { name: "Show Less" })).toHaveAttribute("aria-expanded", "true")
  })

  it("omits horizontal rules when noBorder is true", () => {
    const { container } = render(<ShowMore noBorder />)
    expect(container.querySelector('[role="separator"]')).toBeNull()
  })
})

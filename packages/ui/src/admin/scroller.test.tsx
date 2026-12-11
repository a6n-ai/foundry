// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Scroller } from "./scroller"

afterEach(cleanup)

describe("Scroller", () => {
  it("renders overflow axis and scrolls when directional buttons are clicked", () => {
    const { container } = render(
      <Scroller height={220} overflow="x" width="100%" withButtons childrenContainerClassName="gap-4">
        <div style={{ width: 200 }}>One</div>
        <div style={{ width: 200 }}>Two</div>
      </Scroller>
    )

    const viewport = container.querySelector("[data-slot='scroller'] > div") as HTMLElement
    const scrollBy = vi.fn()
    viewport.scrollBy = scrollBy

    fireEvent.click(screen.getByRole("button", { name: "Scroll items right" }))
    expect(scrollBy).toHaveBeenCalledWith({ left: 160, top: 0, behavior: "smooth" })

    fireEvent.click(screen.getByRole("button", { name: "Scroll items left" }))
    expect(scrollBy).toHaveBeenCalledWith({ left: -160, top: 0, behavior: "smooth" })
  })
})

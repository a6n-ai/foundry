// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Banner } from "./banner"

afterEach(cleanup)

describe("Banner", () => {
  it("renders announcement content and button link", () => {
    render(
      <Banner button={{ href: "/changelog", content: "Read more" }} className="p-4">
        <b>Big News</b> – New components available
      </Banner>
    )
    expect(screen.getByRole("region", { name: "Announcement" })).toHaveTextContent("Big News – New components available")
    expect(screen.getByRole("link", { name: "Read more" })).toHaveAttribute("href", "/changelog")
  })

  it("announces error banners as alerts and supports dismiss", () => {
    const onDismiss = vi.fn()
    render(
      <Banner variant="error" onDismiss={onDismiss}>
        Service degraded
      </Banner>
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Error: Service degraded")
    fireEvent.click(screen.getByRole("button", { name: "Dismiss banner" }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})

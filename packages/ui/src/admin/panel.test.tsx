// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { Panel } from "./panel"

afterEach(cleanup)

describe("Panel", () => {
  it("heads a titled panel with its title and action", () => {
    render(
      <Panel flush title="Pricing" action={<a href="#c">Customer profile</a>}>
        body
      </Panel>,
    )
    expect(screen.getByRole("heading", { level: 2, name: "Pricing" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Customer profile" })).toBeInTheDocument()
  })

  // jsdom lays nothing out: without a minmax(0,1fr) column a wide child stretches the card past the screen.
  it("keeps wide content inside a titled panel", () => {
    render(<Panel title="Pricing">body</Panel>)
    const heading = screen.getByRole("heading")
    expect(heading.closest("section")).toHaveClass("grid-cols-1")
    expect(heading.parentElement).toHaveClass("grid-cols-1")
  })

  it("adds no heading without a title", () => {
    render(<Panel>body</Panel>)
    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  })
})

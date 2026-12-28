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

  it("adds no heading without a title", () => {
    render(<Panel>body</Panel>)
    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  })
})

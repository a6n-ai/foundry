// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { StatCards, statGrid } from "./stat-cards"

afterEach(cleanup)

describe("StatCards", () => {
  it("shows each card's label, value and hint", () => {
    render(<StatCards items={[{ label: "Paid", value: "$240", hint: "Nothing refunded" }]} />)
    expect(screen.getByRole("heading", { name: "Paid" })).toBeInTheDocument()
    expect(screen.getByText("$240")).toBeInTheDocument()
    expect(screen.getByText("Nothing refunded")).toBeInTheDocument()
  })

  it("renders nothing for no items", () => {
    expect(render(<StatCards items={[]} />).container).toBeEmptyDOMElement()
  })

  it("leaves no empty cell for five cards", () => {
    expect(statGrid(5)).toEqual({ grid: expect.stringContaining("xl:grid-cols-5"), last: expect.stringContaining("col-span-2") })
  })
})

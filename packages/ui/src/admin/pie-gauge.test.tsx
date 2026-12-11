// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { PieGauge } from "./pie-gauge"

afterEach(cleanup)

describe("PieGauge", () => {
  it("clamps out-of-range and non-finite values and exposes meter semantics", () => {
    render(
      <>
        <PieGauge value={150} aria-label="Full" />
        <PieGauge value={Number.NaN} aria-label="Empty" />
        <PieGauge value={50} size={24} color="blue-900" aria-label="Half" />
      </>
    )
    expect(screen.getByRole("meter", { name: "Full" })).toHaveAttribute("aria-valuenow", "100")
    expect(screen.getByRole("meter", { name: "Empty" })).toHaveAttribute("aria-valuenow", "0")
    const half = screen.getByRole("meter", { name: "Half" })
    expect(half).toHaveAttribute("width", "24")
    expect(half).toHaveAttribute("height", "24")
  })
})

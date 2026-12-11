// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Gauge } from "./gauge"

afterEach(cleanup)

describe("Gauge", () => {
  it("renders progressbar semantics and numeric value when showValue is enabled", () => {
    render(<Gauge aria-label="Cache hit rate" showValue size="medium" value={84} />)
    const gauge = screen.getByRole("progressbar", { name: "Cache hit rate" })
    expect(gauge).toHaveAttribute("aria-valuemin", "0")
    expect(gauge).toHaveAttribute("aria-valuemax", "100")
    expect(gauge).toHaveAttribute("aria-valuenow", "84")
    expect(screen.getByText("84")).toBeInTheDocument()
  })

  it("omits aria-valuenow when indeterminate", () => {
    render(<Gauge aria-label="Calculating" indeterminate value={25} />)
    const gauge = screen.getByRole("progressbar", { name: "Calculating" })
    expect(gauge).not.toHaveAttribute("aria-valuenow")
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Progress } from "./progress"

afterEach(cleanup)

describe("Progress", () => {
  it("computes percentage from value and max with progressbar semantics", () => {
    render(<Progress aria-label="Upload" value={30} max={40} type="success" />)
    const bar = screen.getByRole("progressbar", { name: "Upload" })
    expect(bar).toHaveAttribute("aria-valuemin", "0")
    expect(bar).toHaveAttribute("aria-valuemax", "40")
    expect(bar).toHaveAttribute("aria-valuenow", "30")
    const indicator = bar.querySelector('[data-slot="progress-indicator"]')!
    expect(indicator).toHaveStyle({ width: "75%" })
    expect(indicator).toHaveClass("bg-(--success,var(--foreground))")
  })

  it("applies dynamic threshold colors and renders accessible stops", () => {
    render(
      <Progress
        aria-label="Build"
        value={55}
        colors={{ 0: "var(--foreground)", 50: "var(--warning)" }}
        stops={[{ value: 50, tooltip: "Halfway", ariaLabel: "Halfway complete" }]}
      />
    )
    const bar = screen.getByRole("progressbar", { name: "Build" })
    const indicator = bar.querySelector('[data-slot="progress-indicator"]')!
    expect(indicator).toHaveStyle({ backgroundColor: "var(--warning)" })
    expect(screen.getByRole("button", { name: "Halfway complete" })).toBeInTheDocument()
  })
})

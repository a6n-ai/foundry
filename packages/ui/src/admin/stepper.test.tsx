// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Stepper } from "./stepper"

afterEach(cleanup)

const steps = [
  { label: "Scheduled", detail: "Changes closed" },
  { label: "On the way", detail: "Driver Sam" },
  { label: "Delivered" },
]

const states = () => screen.getAllByRole("listitem").map((li) => li.getAttribute("data-state"))

describe("Stepper", () => {
  it("marks steps before the current one complete and the current one as the current step", () => {
    render(<Stepper steps={steps} current={1} aria-label="Delivery progress" />)

    expect(screen.getByRole("list", { name: "Delivery progress" })).toBeInTheDocument()
    expect(states()).toEqual(["completed", "active", "upcoming"])
    expect(screen.getAllByRole("listitem")[1]).toHaveAttribute("aria-current", "step")
    expect(screen.getByText("Driver Sam")).toBeInTheDocument()
  })

  it("marks every step complete when current is past the last step", () => {
    render(<Stepper steps={steps} current={3} />)

    expect(states()).toEqual(["completed", "completed", "completed"])
    expect(screen.queryByRole("listitem", { current: "step" })).not.toBeInTheDocument()
  })

  it("tells screen readers which steps are complete, not only colour and icon", () => {
    render(<Stepper steps={steps} current={1} />)

    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Completed")
    expect(screen.getAllByRole("listitem")[2]).not.toHaveTextContent("Completed")
  })
})

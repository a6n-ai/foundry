// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { FilterPills } from "./filter-pills"

afterEach(cleanup)

const pills = [
  { value: "open", label: "Open", count: 0 },
  { value: "unread", label: "Unread", count: 4 },
  { value: "mine", label: "Mine", count: 120 },
]
const more = [{ value: "solved", label: "Solved" }]

function show(value: string) {
  const onChange = vi.fn()
  const ui = (next: string) => <FilterPills label="Conversations" pills={pills} more={more} value={next} onChange={onChange} />
  const { rerender } = render(ui(value))
  return { onChange, load: (next: string) => rerender(ui(next)) }
}

const pressed = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-pressed")

describe("FilterPills", () => {
  it("shows counts, leaves out zero and caps at 99+", () => {
    show("open")
    expect(screen.getByRole("button", { name: "Open" })).toHaveTextContent(/^Open$/)
    expect(screen.getByRole("button", { name: /Unread/ })).toHaveTextContent("Unread4")
    expect(screen.getByRole("button", { name: /Mine/ })).toHaveTextContent("Mine99+")
  })

  it("marks the picked pill at the click, before its list has loaded", () => {
    const { onChange, load } = show("open")
    fireEvent.click(screen.getByRole("button", { name: /Unread/ }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith("unread")
    expect(screen.getByRole("button", { name: /Unread/ })).toHaveAttribute("aria-pressed", "true")
    expect(pressed("Open")).toBe("false")
    load("unread")
    load("open")
    expect(pressed("Open")).toBe("true")
  })

  it("keeps the chosen pill when it is pressed again", () => {
    const { onChange } = show("open")
    fireEvent.click(screen.getByRole("button", { name: "Open" }))
    expect(onChange).not.toHaveBeenCalled()
    expect(pressed("Open")).toBe("true")
  })

  it("names a chosen rarer view on the arrow", () => {
    show("solved")
    const arrow = screen.getByRole("button", { name: "Solved, more views" }).querySelector("svg")
    expect(arrow).not.toBeNull()
    // In one box with the label, Button would stack the two.
    expect(screen.getByText("Solved").parentElement).not.toContainElement(arrow as SVGElement)
    expect(pressed("Open")).toBe("false")
  })

  it("has no arrow without rarer views", () => {
    render(<FilterPills label="Mail" pills={pills} value="open" onChange={() => {}} />)
    expect(screen.queryByRole("button", { name: "More views" })).toBeNull()
  })
})

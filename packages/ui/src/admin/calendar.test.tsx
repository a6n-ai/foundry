// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { Calendar } from "./calendar"

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
  Element.prototype.getAnimations = () => []
  Element.prototype.scrollIntoView = function () {}
  Element.prototype.checkVisibility = () => true
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList
  document.elementFromPoint = () => null
  document.elementsFromPoint = () => []
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent: "[popover][data-open] { display: block !important }",
    })
  )
})

afterEach(cleanup)

describe("admin Calendar", () => {
  it("opens popover, applies preset, displays pinnedTimezone, and clears range", () => {
    const onChange = vi.fn()
    const presets = {
      "last-7-days": {
        text: "Last 7 Days",
        start: new Date("2026-10-01T00:00:00"),
        end: new Date("2026-10-08T00:00:00"),
      },
    }
    render(
      <Calendar
        allowClear
        presets={presets}
        pinnedTimezone="America/Los_Angeles"
        onChange={onChange}
      />
    )
    fireEvent.click(screen.getByRole("button", { name: "Select Date Range" }))
    expect(screen.getByText("America/Los_Angeles")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Last 7 Days" }))
    expect(onChange).toHaveBeenCalledWith({
      start: presets["last-7-days"].start,
      end: presets["last-7-days"].end,
    })
    fireEvent.click(screen.getByRole("button", { name: "Clear" }))
    expect(onChange).toHaveBeenLastCalledWith(undefined)
  })
})

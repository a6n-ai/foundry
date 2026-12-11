// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { Select } from "./select"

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

describe("admin Select", () => {
  it("parses native option children, supports label/error, and selects items", () => {
    const onChange = vi.fn()
    render(
      <Select
        label="Fruit"
        placeholder="Select a fruit"
        error="Fruit is required."
        onChange={onChange}
      >
        <option value="apple">Apple</option>
        <option value="banana">Banana</option>
      </Select>
    )
    const trigger = screen.getByRole("combobox", { name: "Fruit" })
    expect(trigger).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByRole("alert")).toHaveTextContent("Fruit is required.")
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole("option", { name: "Banana" }))
    act(() => {})
    expect(onChange).toHaveBeenCalledWith("banana")
  })
})

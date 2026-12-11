// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { Tooltip } from "./tooltip"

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

describe("admin Tooltip", () => {
  it("opens on focus with position, boxAlign, and semantic type", async () => {
    render(
      <Tooltip text="Rate limit: 100/min" position="bottom" boxAlign="left" type="warning" tip={false}>
        <span>Info</span>
      </Tooltip>
    )
    // The first tooltip in a document installs the keyboard-modality listener in a microtask.
    await act(async () => {})
    const trigger = screen.getByText("Info")
    fireEvent.keyDown(document.body, { key: "Tab" })
    act(() => trigger.focus())
    expect(trigger).toHaveFocus()
    const tip = screen.getByRole("tooltip")
    expect(tip).toHaveAttribute("data-open")
    expect(tip).toHaveAttribute("data-type", "warning")
    expect(tip).toHaveClass("bg-(--warning,var(--foreground))")
    expect(tip).toHaveTextContent("Rate limit: 100/min")
  })
})

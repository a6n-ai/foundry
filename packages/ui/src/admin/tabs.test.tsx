// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { Tabs } from "./tabs"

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
})

afterEach(cleanup)

describe("admin Tabs", () => {
  it("switches selected tab via Geist tabs array and respects disabled tabs", () => {
    function Demo() {
      const [selected, setSelected] = useState("apple")
      return (
        <Tabs
          selected={selected}
          setSelected={setSelected}
          tabs={[
            { title: "Apple", value: "apple" },
            { title: "Orange", value: "orange" },
            { title: "Mango", value: "mango", disabled: true, tooltip: "Unavailable" },
          ]}
        />
      )
    }
    render(<Demo />)
    fireEvent.click(screen.getByRole("tab", { name: "Orange" }))
    expect(screen.getByRole("tab", { name: "Orange" })).toHaveAttribute("aria-selected", "true")
    const mango = screen.getByRole("tab", { name: "Mango" })
    // The primitive keeps a disabled tab focusable (so its tooltip works) and marks it with aria-disabled.
    expect(mango).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(mango)
    expect(mango).toHaveAttribute("aria-selected", "false")
    expect(screen.getByRole("tab", { name: "Orange" })).toHaveAttribute("aria-selected", "true")
  })
})

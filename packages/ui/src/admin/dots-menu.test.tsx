// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { DotsMenu, MenuItem } from "./dots-menu"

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

describe("DotsMenu", () => {
  it("opens menu items on click and invokes item handlers", async () => {
    const onSelect = vi.fn()
    render(
      <DotsMenu>
        <MenuItem onClick={onSelect}>View Build Logs</MenuItem>
        <MenuItem disabled>View Projects</MenuItem>
      </DotsMenu>
    )

    fireEvent.click(screen.getByRole("button", { name: "More options" }))
    const item = await screen.findByRole("menuitem", { name: "View Build Logs" })
    fireEvent.click(item)
    await waitFor(() => expect(onSelect).toHaveBeenCalledTimes(1))
  })

  it("supports disabled trigger state", () => {
    render(
      <DotsMenu disabled>
        <MenuItem>View Build Logs</MenuItem>
      </DotsMenu>
    )
    expect(screen.getByRole("button", { name: "More options" })).toBeDisabled()
  })
})

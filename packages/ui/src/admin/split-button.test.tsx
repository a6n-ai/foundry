// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { SplitButton, SplitButtonMenuItem } from "./split-button"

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

describe("SplitButton", () => {
  it("runs primary action and opens secondary dropdown menu items", async () => {
    const onPrimary = vi.fn()
    const onAlt = vi.fn()

    render(
      <SplitButton
        buttonProps={{ onClick: onPrimary, size: "small", variant: "secondary" }}
        menuButtonLabel="Select save method"
        menuItems={
          <>
            <SplitButtonMenuItem title="Save" description="Save changes" menuItemProps={{ onClick: onPrimary }} />
            <SplitButtonMenuItem title="Save + Redeploy" description="Create a new deployment" menuItemProps={{ onClick: onAlt }} />
          </>
        }
      >
        Save
      </SplitButton>
    )

    fireEvent.click(screen.getByRole("button", { name: "Save" }))
    expect(onPrimary).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Select save method" }))
    const altItem = await screen.findByRole("menuitem", { name: /Save \+ Redeploy/ })
    fireEvent.click(altItem)
    expect(onAlt).toHaveBeenCalledTimes(1)
  })
})

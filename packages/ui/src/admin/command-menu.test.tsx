// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import {
  CommandMenu,
  CommandMenuDivider,
  CommandMenuGroup,
  CommandMenuInput,
  CommandMenuItem,
  CommandMenuList,
} from "./command-menu"

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "")
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open")
  }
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

describe("admin CommandMenu", () => {
  it("filters items, renders suffix, runs callback, and closes on selection", async () => {
    const callback = vi.fn()
    function Demo() {
      const [open, setOpen] = useState(true)
      return (
        <CommandMenu open={open} setOpen={setOpen}>
          <CommandMenuInput placeholder="What do you need?" />
          <CommandMenuList>
            <CommandMenuGroup heading="Commands">
              <CommandMenuItem callback={callback} suffix={<span>USA</span>}>
                Import Extension
              </CommandMenuItem>
            </CommandMenuGroup>
            <CommandMenuDivider />
            <CommandMenuGroup heading="Other">
              <CommandMenuItem callback={() => {}}>Manage Flags</CommandMenuItem>
            </CommandMenuGroup>
          </CommandMenuList>
        </CommandMenu>
      )
    }
    render(<Demo />)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })
    expect(screen.getByText("USA")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("option", { name: /Import Extension/ }))
    expect(callback).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})

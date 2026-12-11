// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { Button } from "./button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./sheet"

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

describe("admin Sheet", () => {
  it("is non-modal unless asked", () => {
    for (const modal of [undefined, true]) {
      render(
        <Sheet modal={modal}>
          <SheetTrigger>Open</SheetTrigger>
          <SheetContent>
            <SheetTitle>Details</SheetTitle>
          </SheetContent>
        </Sheet>
      )
      fireEvent.click(screen.getByRole("button", { name: "Open" }))
      expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe(modal ? "true" : null)
      cleanup()
    }
  })

  it("supports asChild triggers, SheetContent side/variant, and SheetFooter", () => {
    render(
      <Sheet modal>
        <SheetTrigger asChild>
          <Button>Open Sheet</Button>
        </SheetTrigger>
        <SheetContent side="left" variant="edge">
          <SheetHeader>
            <SheetTitle>Details</SheetTitle>
            <SheetDescription>Inspect row.</SheetDescription>
          </SheetHeader>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="secondary">Close</Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    )
    fireEvent.click(screen.getByRole("button", { name: "Open Sheet" }))
    const sheet = screen.getByRole("dialog", { name: "Details" })
    expect(sheet).toHaveAttribute("data-side", "left")
    expect(sheet).toHaveAttribute("data-variant", "edge")
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})

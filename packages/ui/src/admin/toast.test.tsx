// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { Toaster, toast, useToasts } from "./toast"

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
  Element.prototype.getAnimations = () => []
  Element.prototype.scrollIntoView = function () {}
  Element.prototype.checkVisibility = () => true
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  document.head.append(
    Object.assign(document.createElement("style"), { textContent: "[popover] { display: block !important }" })
  )
})

afterEach(() => {
  act(() => {
    toast.dismiss()
  })
  cleanup()
})

describe("admin Toast (useToasts)", () => {
  it("displays message with action and semantic success/error toasts", async () => {
    const onUndo = vi.fn()
    function Demo() {
      const toasts = useToasts()
      return (
        <>
          <button
            type="button"
            onClick={() => toasts.message({ text: "Copied link", preserve: true, onUndoAction: onUndo })}
          >
            Trigger
          </button>
          <button type="button" onClick={() => toasts.success("Saved")}>
            Success
          </button>
          <button type="button" onClick={() => toasts.error("Failed")}>
            Error
          </button>
        </>
      )
    }
    render(
      <>
        <Toaster />
        <Demo />
      </>
    )
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }))
    expect(await screen.findByText("Copied link")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Undo" }))
    expect(onUndo).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Success" }))
    expect((await screen.findByText("Saved")).closest("[data-slot=toast]")).toHaveAttribute("data-type", "success")
    expect(document.querySelector('[class*="[&_[data-type=success]>svg]:text-(--success"]')).not.toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Error" }))
    expect((await screen.findByText("Failed")).closest("[data-slot=toast]")).toHaveAttribute("data-type", "error")
  })
})

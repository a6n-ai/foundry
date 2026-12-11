// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { DestructiveActionModal } from "./destructive-action-modal"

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

describe("DestructiveActionModal", () => {
  it("gates confirmation until phrase matches exactly and shows irreversibility band and error", () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()

    render(
      <DestructiveActionModal
        open
        title="Delete Project"
        description="my-project will be permanently deleted."
        confirmLabel="Delete Project"
        verificationLabel="project name"
        verificationPhrase="my-project"
        irreversibleDescription="Deleting my-project cannot be undone."
        error="Couldn’t delete project. Try again."
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    )

    const confirmBtn = screen.getByRole("button", { name: "Delete Project" })
    const input = screen.getByRole("textbox")
    expect(confirmBtn).toBeDisabled()
    expect(screen.getByText("Deleting my-project cannot be undone.")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t delete project. Try again.")

    fireEvent.keyDown(input, { key: "Enter" })
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: "my-project" } })
    expect(confirmBtn).toBeEnabled()
    fireEvent.keyDown(input, { key: "Enter" })
    expect(onConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

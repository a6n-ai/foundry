// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { toast } from "../toast"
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
  const modal = (phrase: string, onConfirm: () => void | Promise<void>) => (
    <DestructiveActionModal
      open
      title="Delete Project"
      description="Gone for good."
      confirmLabel="Delete"
      verificationPhrase={phrase}
      onCancel={() => {}}
      onConfirm={onConfirm}
    />
  )

  it("calls onConfirm once while it is pending and shows why it failed", async () => {
    let reject!: (err: Error) => void
    const onConfirm = vi.fn(() => new Promise<void>((_, r) => (reject = r)))
    render(modal("my-project", onConfirm))
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "my-project" } })
    const confirm = screen.getByRole("button", { name: "Delete" })
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(confirm).toBeDisabled()

    await act(async () => reject(Object.assign(new Error("Project is locked."), { name: "ValidationError" })))
    expect(screen.getByRole("alert")).toHaveTextContent("Project is locked.")
    expect(toast.toasts()[0]?.title).toBe("Project is locked.")
    expect(confirm).toBeEnabled()
  })

  it("never enables confirm for an empty phrase", () => {
    const onConfirm = vi.fn()
    render(modal("", onConfirm))
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled()
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("gates confirmation until phrase matches exactly and shows irreversibility band and error", async () => {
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
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" })
    })
    expect(onConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

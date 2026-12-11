// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useRef, useState } from "react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import {
  Modal,
  ModalAction,
  ModalActions,
  ModalBody,
  ModalHeader,
  ModalInset,
  ModalSubtitle,
  ModalTitle,
} from "./modal"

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

describe("admin Modal", () => {
  it("supports active, initialFocusRef, inset, and onClickOutside dismissal", async () => {
    function Demo() {
      const [open, setOpen] = useState(false)
      const submitRef = useRef<HTMLButtonElement>(null)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open Modal
          </button>
          <Modal
            active={open}
            initialFocusRef={submitRef}
            onClickOutside={() => setOpen(false)}
          >
            <ModalBody>
              <ModalHeader>
                <ModalTitle>Create Token</ModalTitle>
                <ModalSubtitle>Enter a unique name.</ModalSubtitle>
              </ModalHeader>
              <ModalInset last>Inset body</ModalInset>
            </ModalBody>
            <ModalActions>
              <ModalAction variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </ModalAction>
              <ModalAction ref={submitRef} onClick={() => setOpen(false)}>
                Submit
              </ModalAction>
            </ModalActions>
          </Modal>
        </>
      )
    }
    render(<Demo />)
    fireEvent.click(screen.getByRole("button", { name: "Open Modal" }))
    const dialog = screen.getByRole("dialog", { name: "Create Token" })
    expect(dialog).toHaveTextContent("Inset body")
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toHaveFocus())
    fireEvent.keyDown(dialog, { key: "Escape" })
    act(() => {})
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})

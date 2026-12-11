// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { Feedback } from "./feedback"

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
  // jsdom hides popover elements; show the open one as a browser would.
  document.head.append(Object.assign(document.createElement("style"), { textContent: "[popover][data-open] { display: block !important }" }))
})

afterEach(cleanup)

describe("Feedback", () => {
  it("opens, submits emotion, message, and metadata, and closes the panel", async () => {
    const onSubmit = vi.fn()
    render(<Feedback label="vercel" dryRun metadata={{ userId: "user_12345" }} onSubmit={onSubmit} />)

    fireEvent.click(screen.getByRole("button", { name: "vercel" }))
    fireEvent.click(await screen.findByRole("radio", { name: "Good" }))
    fireEvent.change(screen.getByPlaceholderText("Your feedback..."), { target: { value: "Fast deploy!" } })
    fireEvent.click(screen.getByRole("button", { name: "Send" }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        emotion: "good",
        message: "Fast deploy!",
        topic: undefined,
        label: "vercel",
        metadata: { userId: "user_12345" },
      })
    )
    await waitFor(() => expect(screen.queryByPlaceholderText("Your feedback...")).not.toBeInTheDocument())
  })

  it("expands inline when an emotion is selected and shows topics when enabled", () => {
    render(<Feedback dryRun label="vercel" type="inline" showTopics />)
    expect(screen.queryByPlaceholderText("Your feedback...")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("radio", { name: "Amazing" }))
    expect(screen.getByPlaceholderText("Your feedback...")).toBeInTheDocument()
    expect(screen.getByLabelText("Topic")).toBeInTheDocument()
  })
})

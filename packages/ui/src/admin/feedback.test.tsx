// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { toast } from "../toast"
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
    render(<Feedback label="vercel" metadata={{ userId: "user_12345" }} onSubmit={onSubmit} />)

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

  it("keeps one radio in the tab order and moves with arrow keys, also when the inline form opens", () => {
    render(<Feedback type="inline" />)
    const radio = (name: string) => screen.getByRole("radio", { name })
    expect(radio("Amazing")).toHaveAttribute("tabindex", "0")
    expect(radio("Good")).toHaveAttribute("tabindex", "-1")

    radio("Amazing").focus()
    fireEvent.keyDown(radio("Amazing"), { key: "ArrowRight" })
    expect(radio("Good")).toHaveAttribute("aria-checked", "true")
    expect(radio("Good")).toHaveAttribute("tabindex", "0")
    expect(radio("Good")).toHaveFocus()

    fireEvent.keyDown(radio("Good"), { key: "ArrowUp" })
    expect(radio("Amazing")).toHaveFocus()
    fireEvent.keyDown(radio("Amazing"), { key: "ArrowLeft" })
    expect(radio("Terrible")).toHaveFocus()
    fireEvent.keyDown(radio("Terrible"), { key: "ArrowDown" })
    expect(radio("Amazing")).toHaveFocus()
  })

  it("shows an error toast and keeps the text when onSubmit rejects", async () => {
    const onSubmit = vi.fn(async () => {
      throw new Error("500")
    })
    render(<Feedback type="inline" onSubmit={onSubmit} />)
    fireEvent.click(screen.getByRole("radio", { name: "Good" }))
    fireEvent.change(screen.getByPlaceholderText("Your feedback..."), { target: { value: "Keep me" } })
    fireEvent.click(screen.getByRole("button", { name: "Send" }))

    await waitFor(() => expect(toast.toasts()[0]?.title).toBe("Couldn’t send feedback. Try again."))
    expect(screen.getByPlaceholderText("Your feedback...")).toHaveValue("Keep me")
  })

  it("expands inline when an emotion is selected and shows topics when enabled", () => {
    render(<Feedback dryRun label="vercel" type="inline" showTopics />)
    expect(screen.queryByPlaceholderText("Your feedback...")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("radio", { name: "Amazing" }))
    expect(screen.getByPlaceholderText("Your feedback...")).toBeInTheDocument()
    expect(screen.getByLabelText("Topic")).toBeInTheDocument()
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TextWithCopyButton } from "./text-with-copy-button"

afterEach(cleanup)

const clipboard = (writeText: () => Promise<void>) => {
  const spy = vi.fn(writeText)
  Object.defineProperty(navigator, "clipboard", { value: { writeText: spy }, configurable: true })
  return spy
}

describe("TextWithCopyButton", () => {
  it("copies the text and announces success", async () => {
    const writeText = clipboard(() => Promise.resolve())
    render(<TextWithCopyButton textToCopy="dpl_123" textLabel="Copy config digest" successMessage="Digest copied" />)
    expect(screen.getByText("dpl_123")).toBeInTheDocument()
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy config digest" }))
    })
    expect(writeText).toHaveBeenCalledWith("dpl_123")
    expect(screen.getByRole("status")).toHaveTextContent("Digest copied")
  })

  it("prefixes a bare label and never claims a failed copy", async () => {
    clipboard(() => Promise.reject(new Error("denied")))
    render(<TextWithCopyButton textToCopy="k" textLabel="API key" />)
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy API key" }))
    })
    expect(screen.getByRole("status")).toHaveTextContent("Copy failed")
  })
})

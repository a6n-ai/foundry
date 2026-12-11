// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CopyButton } from "./copy-button"

afterEach(cleanup)

describe("CopyButton", () => {
  it.each([
    ["rejects", { writeText: vi.fn().mockRejectedValue(new Error("denied")) }],
    ["is missing", undefined],
  ])("does not claim success when the clipboard %s", async (_, clipboard) => {
    Object.assign(navigator, { clipboard })
    const onCopy = vi.fn()
    render(<CopyButton textToCopy="lipsum" onCopy={onCopy} />)
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }))
    })
    expect(onCopy).not.toHaveBeenCalled()
    expect(screen.queryByRole("button", { name: "Copied" })).not.toBeInTheDocument()
  })

  it("copies textToCopy to clipboard, shows copied feedback, and calls onCopy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const onCopy = vi.fn()

    render(<CopyButton textToCopy="lipsum" label="copy text" onCopy={onCopy} />)
    const button = screen.getByRole("button", { name: "copy text" })
    fireEvent.click(button)

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("lipsum")
      expect(onCopy).toHaveBeenCalledTimes(1)
      expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument()
    })
  })
})

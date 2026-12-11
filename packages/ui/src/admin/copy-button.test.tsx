// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CopyButton } from "./copy-button"

afterEach(cleanup)

describe("CopyButton", () => {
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

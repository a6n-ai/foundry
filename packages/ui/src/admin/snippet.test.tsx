// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SecretValue, Snippet } from "./snippet"

afterEach(cleanup)

describe("Snippet", () => {
  it("copies multi-line commands without prompt glyph and invokes onCopy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const onCopy = vi.fn()

    render(<Snippet text={["cd project", "pnpm dev"]} onCopy={onCopy} />)
    fireEvent.click(screen.getByRole("button", { name: "Copy" }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("cd project\npnpm dev")
      expect(onCopy).toHaveBeenCalledTimes(1)
      expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument()
    })
  })

  it("supports controlled copied state and placeholder when empty", () => {
    render(<Snippet copied text="" placeholder="Run link command" />)
    expect(screen.getByText("Run link command")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Copied" })).toBeDisabled()
  })
})

describe("Snippet copy failure", () => {
  it.each([
    ["rejects", { writeText: vi.fn().mockRejectedValue(new Error("denied")) }],
    ["is missing", undefined],
  ])("does not claim success when the clipboard %s", async (_, clipboard) => {
    Object.assign(navigator, { clipboard })
    const onCopy = vi.fn()
    render(<Snippet text="pnpm dev" onCopy={onCopy} />)
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }))
    })
    expect(onCopy).not.toHaveBeenCalled()
    expect(screen.queryByRole("button", { name: "Copied" })).not.toBeInTheDocument()
  })
})

describe("Snippet type", () => {
  it("names the status in words and an icon, not colour alone", () => {
    const { container } = render(<Snippet text="pnpm dev" type="warning" />)
    expect(screen.getByText("Warning:")).toHaveClass("sr-only")
    expect(container.querySelector('[data-slot="snippet-status"]')).toHaveAttribute("aria-hidden", "true")
  })
})

describe("SecretValue", () => {
  it("keeps secret masked until revealed while allowing copy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    render(<SecretValue label="API Key" value="secret-token-123" />)
    expect(screen.queryByText("secret-token-123")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Copy API Key" }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("secret-token-123"))

    fireEvent.click(screen.getByRole("button", { name: "Reveal API Key" }))
    expect(screen.getByText("secret-token-123")).toBeInTheDocument()
  })
})

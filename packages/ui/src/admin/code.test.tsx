// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Code } from "./code"

afterEach(cleanup)

describe("Code", () => {
  it("does not claim success when the clipboard rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"))
    Object.assign(navigator, { clipboard: { writeText } })
    render(<Code copyable>{"x"}</Code>)
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy code" }))
    })
    expect(screen.queryByRole("button", { name: "Copied code" })).not.toBeInTheDocument()
  })

  it("renders plain code with syntax attribute, optional line numbers, and copy action", async () => {
    const writeText = vi.fn(async () => {})
    Object.assign(navigator, { clipboard: { writeText } })

    render(
      <Code syntax="javascript" showLineNumbers copyable>
        {"const a = 1\nconst b = 2"}
      </Code>
    )

    expect(screen.getByText("const a = 1")).toBeInTheDocument()
    expect(document.querySelector("[data-syntax='javascript']")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Copy code" }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("const a = 1\nconst b = 2"))
  })
})

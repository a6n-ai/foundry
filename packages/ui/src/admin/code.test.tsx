// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Code } from "./code"

afterEach(cleanup)

describe("Code", () => {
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

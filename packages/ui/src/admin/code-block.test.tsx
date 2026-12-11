// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CodeBlock } from "./code-block"

afterEach(cleanup)

describe("CodeBlock", () => {
  it("renders filename, clickable line numbers, diff/highlighted lines, and copies raw code", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    const code = "const a = 1\nconst b = 2\nconst c = 3"
    render(
      <CodeBlock
        filename="index.ts"
        language="ts"
        highlightedLinesNumbers={[1]}
        addedLinesNumbers={[2]}
        removedLinesNumbers={[3]}
      >
        {code}
      </CodeBlock>
    )

    expect(screen.getByText("index.ts")).toBeInTheDocument()
    const line1 = document.getElementById("L1")!
    const line2 = document.getElementById("L2")!
    const line3 = document.getElementById("L3")!
    expect(line1).toHaveAttribute("data-highlighted", "true")
    expect(line2).toHaveAttribute("data-diff", "added")
    expect(line3).toHaveAttribute("data-diff", "removed")

    fireEvent.click(screen.getByRole("link", { name: "Line 2" }))
    expect(screen.getByRole("link", { name: "Line 2" })).toHaveAttribute("aria-current", "true")

    fireEvent.click(screen.getByRole("button", { name: "Copy code" }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(code))
  })

  it("switches languages via tabs switcher", () => {
    const onChange = vi.fn()
    render(
      <CodeBlock
        language="js"
        tabs={{
          options: [
            { label: "JavaScript", value: "js" },
            { label: "TypeScript", value: "ts" },
          ],
          value: "js",
          onChange,
        }}
      >
        {"const x = 1"}
      </CodeBlock>
    )

    fireEvent.click(screen.getByRole("tab", { name: "TypeScript" }))
    expect(onChange).toHaveBeenCalledWith("ts")
  })
})

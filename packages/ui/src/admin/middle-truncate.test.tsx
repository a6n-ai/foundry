// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MiddleTruncate } from "./middle-truncate"

afterEach(cleanup)

describe("MiddleTruncate", () => {
  it("splits head and tail and keeps the whole string readable", () => {
    const { container } = render(<MiddleTruncate value="abcdefghijklmnop" />)
    const root = container.firstElementChild!
    expect(root).toHaveAttribute("title", "abcdefghijklmnop")
    expect(root.textContent).toBe("abcdefghijklmnop")
    const [head, tail] = root.children
    expect(head).toHaveTextContent("abcdefghij")
    expect(head).toHaveClass("truncate")
    expect(tail).toHaveTextContent("klmnop")
  })

  it("copies the full value, not the two visual halves", () => {
    const { container } = render(<MiddleTruncate value="abcdefghijklmnop" />)
    const setData = vi.fn()
    fireEvent.copy(container.firstElementChild!, { clipboardData: { setData } })
    expect(setData).toHaveBeenCalledWith("text/plain", "abcdefghijklmnop")
  })

  it("leaves a short string whole", () => {
    const { container } = render(<MiddleTruncate value="a.tsx" />)
    expect(container.firstElementChild!.children).toHaveLength(1)
    expect(container.textContent).toBe("a.tsx")
  })
})

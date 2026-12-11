// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Textarea } from "./textarea"

afterEach(cleanup)

describe("admin Textarea", () => {
  it("renders size, error message, and readOnly state", () => {
    render(<Textarea label="Notes" size="small" error="Notes are required." readOnly />)
    const box = screen.getByLabelText("Notes")
    expect(box).toHaveAttribute("aria-invalid", "true")
    expect(box).toHaveAttribute("readonly")
    expect(box).toHaveClass("text-xs")
    expect(screen.getByRole("alert")).toHaveTextContent("Notes are required.")
  })
})

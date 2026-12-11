// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Kbd } from "./keyboard-input"

afterEach(cleanup)

describe("admin Kbd", () => {
  it("renders modifier symbols, key text, and small size", () => {
    render(
      <>
        <Kbd meta shift>K</Kbd>
        <Kbd small>/</Kbd>
      </>
    )
    const combo = screen.getByText("K").closest("kbd")!
    expect(combo).toHaveTextContent(/⌘|Ctrl/)
    expect(combo).toHaveTextContent("⇧")
    const slash = screen.getByText("/")
    expect(slash).toHaveAttribute("data-size", "small")
  })
})

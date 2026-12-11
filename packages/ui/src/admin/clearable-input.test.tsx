// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ClearableInput } from "./clearable-input"

afterEach(cleanup)

describe("ClearableInput", () => {
  it("clears controlled value via button and Escape and invokes onClear", () => {
    const onClear = vi.fn()
    function Controlled() {
      const [value, setValue] = useState("hello")
      return (
        <ClearableInput
          label="Email"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onClear={onClear}
        />
      )
    }

    render(<Controlled />)
    const input = screen.getByLabelText("Email")
    expect(input).toHaveValue("hello")

    fireEvent.click(screen.getByRole("button", { name: "Clear" }))
    expect(input).toHaveValue("")
    expect(onClear).toHaveBeenCalledTimes(1)

    fireEvent.change(input, { target: { value: "again" } })
    expect(input).toHaveValue("again")
    fireEvent.keyDown(input, { key: "Escape" })
    expect(input).toHaveValue("")
    expect(onClear).toHaveBeenCalledTimes(2)
  })

  it("shows cmdk badge when empty and focuses on Cmd+K", () => {
    render(<ClearableInput aria-label="Quick find" cmdk value="" onChange={() => {}} />)
    expect(screen.getByText("⌘K")).toBeInTheDocument()
    fireEvent.keyDown(window, { key: "k", metaKey: true })
    expect(screen.getByLabelText("Quick find")).toHaveFocus()
  })
})

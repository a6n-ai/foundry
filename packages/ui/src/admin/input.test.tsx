// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Input, SearchInput } from "./input"

afterEach(cleanup)

describe("admin Input and SearchInput", () => {
  it("renders label, prefix/suffix, and inline error message", () => {
    render(
      <Input
        label="Domain"
        prefix="https://"
        suffix=".com"
        error="Domain is required."
        placeholder="example"
      />
    )
    const input = screen.getByLabelText("Domain")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByText("https://")).toBeInTheDocument()
    expect(screen.getByText(".com")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("Domain is required.")
  })

  it("SearchInput swaps cmdk hint to Esc when dirty and clears on Escape", () => {
    function Demo() {
      const [val, setVal] = useState("")
      return (
        <SearchInput
          cmdk
          placeholder="Search projects"
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
      )
    }
    render(<Demo />)
    const search = screen.getByRole("searchbox", { name: "Search projects" })
    expect(screen.getByText("K")).toBeInTheDocument()
    fireEvent.change(search, { target: { value: "api" } })
    expect(screen.getByText("Esc")).toBeInTheDocument()
    fireEvent.keyDown(search, { key: "Escape" })
    expect(search).toHaveValue("")
  })
})

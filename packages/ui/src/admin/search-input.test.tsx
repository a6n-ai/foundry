// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SearchInput } from "./search-input"

afterEach(cleanup)

describe("SearchInput", () => {
  it("supports standard onChange, clear button, and loading state", () => {
    const onValueChange = vi.fn()
    function Demo() {
      const [value, setValue] = useState("Project A")
      return (
        <SearchInput
          aria-label="Search projects"
          loading
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onValueChange={onValueChange}
        />
      )
    }

    const { container } = render(<Demo />)
    expect(container.querySelector('[data-slot="spinner"]')).not.toBeNull()
    const input = screen.getByRole("searchbox", { name: "Search projects" })
    expect(input).toHaveValue("Project A")

    fireEvent.click(screen.getByRole("button", { name: "Clear" }))
    expect(input).toHaveValue("")
    expect(onValueChange).toHaveBeenCalledWith("")
  })
})

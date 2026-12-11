// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Checkbox } from "./checkbox"

afterEach(cleanup)

describe("admin Checkbox", () => {
  it("toggles via label click and supports indeterminate state", () => {
    function Demo() {
      const [checked, setChecked] = useState(false)
      return (
        <>
          <Checkbox checked={checked} onChange={() => setChecked((v) => !v)}>
            Option 1
          </Checkbox>
          <Checkbox indeterminate aria-label="Partial" />
        </>
      )
    }
    render(<Demo />)
    fireEvent.click(screen.getByText("Option 1"))
    expect(screen.getByRole("checkbox", { name: "Option 1" })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("checkbox", { name: "Partial" })).toHaveAttribute("aria-checked", "mixed")
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Toggle } from "./toggle"

afterEach(cleanup)

describe("admin Toggle (boolean switch)", () => {
  it("toggles controlled state with label, direction, and state icons", () => {
    function Demo() {
      const [on, setOn] = useState(false)
      return (
        <Toggle
          checked={on}
          onChange={setOn}
          direction="switch-first"
          color="amber"
          icon={{ checked: <span data-testid="on" />, unchecked: <span data-testid="off" /> }}
        >
          Enable Firewall
        </Toggle>
      )
    }
    render(<Demo />)
    const sw = screen.getByRole("switch", { name: "Enable Firewall" })
    expect(sw).toHaveAttribute("aria-checked", "false")
    expect(sw).toHaveClass("data-checked:bg-(--warning,var(--foreground))")
    expect(sw).not.toHaveClass("data-checked:bg-primary")
    expect(screen.getByTestId("off")).toBeInTheDocument()
    fireEvent.click(sw)
    expect(sw).toHaveAttribute("aria-checked", "true")
    expect(screen.getByTestId("on")).toBeInTheDocument()
  })
})

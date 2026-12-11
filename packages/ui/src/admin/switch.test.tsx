// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Switch, SwitchControl } from "./switch"

afterEach(cleanup)

describe("admin Switch (segmented control)", () => {
  it("selects defaultChecked SwitchControl and keeps one active on click", () => {
    const onChange = vi.fn()
    render(
      <Switch name="view" onChange={onChange}>
        <SwitchControl defaultChecked label="Source" value="source" />
        <SwitchControl label="Output" value="output" />
      </Switch>
    )
    const source = screen.getByRole("button", { name: "Source" })
    const output = screen.getByRole("button", { name: "Output" })
    expect(source).toHaveAttribute("data-pressed")
    fireEvent.click(output)
    expect(onChange).toHaveBeenCalledWith("output")
    expect(output).toHaveAttribute("data-pressed")
    fireEvent.click(output)
    expect(output).toHaveAttribute("data-pressed")
  })
})

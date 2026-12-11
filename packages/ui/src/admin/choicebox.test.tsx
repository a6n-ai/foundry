// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChoiceboxGroup, ChoiceboxGroupItem } from "./choicebox"

afterEach(cleanup)

const radios = (onChange: (v: string) => void, disabled = false) => (
  <ChoiceboxGroup label="Select a plan" value="trial" onChange={onChange} disabled={disabled}>
    <ChoiceboxGroupItem value="trial" title="Pro Trial" description="Free for two weeks" />
    <ChoiceboxGroupItem value="pro" title="Pro" description="Get started now" />
  </ChoiceboxGroup>
)

describe("ChoiceboxGroup", () => {
  it("is named by its label and chooses from anywhere in the tile", () => {
    const onChange = vi.fn()
    render(radios(onChange))
    expect(screen.getByRole("radiogroup", { name: "Select a plan" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /Pro Trial/ })).toBeChecked()
    fireEvent.click(screen.getByText("Get started now"))
    expect(onChange).toHaveBeenCalledWith("pro")
  })

  it("moves the choice with the arrow keys", async () => {
    const onChange = vi.fn()
    render(radios(onChange))
    const first = screen.getByRole("radio", { name: /Pro Trial/ })
    first.focus()
    fireEvent.keyDown(first, { key: "ArrowDown" })
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledWith("pro"))
  })

  it("does not change while disabled", () => {
    const onChange = vi.fn()
    render(radios(onChange, true))
    fireEvent.click(screen.getByText("Get started now"))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("adds and removes values as checkboxes", () => {
    const onChange = vi.fn()
    render(
      <ChoiceboxGroup type="checkbox" label="Add-ons" value={["a"]} onChange={onChange}>
        <ChoiceboxGroupItem value="a" title="Alpha" />
        <ChoiceboxGroupItem value="b" title="Beta" description="Second" />
      </ChoiceboxGroup>
    )
    expect(screen.getByRole("group", { name: "Add-ons" })).toBeInTheDocument()
    fireEvent.click(screen.getByText("Second"))
    expect(onChange).toHaveBeenLastCalledWith(["a", "b"])
    fireEvent.click(screen.getByRole("checkbox", { name: /Alpha/ }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})

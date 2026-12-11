// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Combobox, ComboboxInput, ComboboxList, ComboboxOption } from "./combobox"

afterEach(cleanup)

describe("Combobox", () => {
  it("filters options on input, selects with keyboard, and clears selection", () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>("b")
      return (
        <Combobox aria-label="Search" clearable value={value} onChange={setValue} placeholder="Search...">
          <ComboboxInput />
          <ComboboxList emptyMessage="Nothing found">
            <ComboboxOption value="a">One</ComboboxOption>
            <ComboboxOption value="b">Two</ComboboxOption>
            <ComboboxOption value="c">Three</ComboboxOption>
          </ComboboxList>
        </Combobox>
      )
    }

    render(<Controlled />)
    const input = screen.getByRole("combobox", { name: "Search" })
    expect(input).toHaveValue("Two")

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: "th" } })
    expect(screen.getByRole("option", { name: "Three" })).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "One" })).toBeNull()

    fireEvent.keyDown(input, { key: "ArrowDown" })
    fireEvent.keyDown(input, { key: "Enter" })
    expect(input).toHaveValue("Three")

    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }))
    expect(input).toHaveValue("")
  })

  it("shows the label when options load after the value is set", () => {
    const ui = (loaded: boolean) => (
      <Combobox aria-label="Search" value="b">
        <ComboboxInput />
        <ComboboxList>{loaded ? <ComboboxOption value="b">Two</ComboboxOption> : null}</ComboboxList>
      </Combobox>
    )
    const { rerender } = render(ui(false))
    rerender(ui(true))
    expect(screen.getByRole("combobox", { name: "Search" })).toHaveValue("Two")
  })

  it("closes the list when focus leaves", () => {
    render(
      <Combobox aria-label="Search">
        <ComboboxInput />
        <ComboboxList>
          <ComboboxOption value="a">One</ComboboxOption>
        </ComboboxList>
      </Combobox>
    )
    const input = screen.getByRole("combobox", { name: "Search" })
    fireEvent.focus(input)
    expect(input).toHaveAttribute("aria-expanded", "true")
    fireEvent.blur(input, { relatedTarget: document.body })
    expect(input).toHaveAttribute("aria-expanded", "false")
  })

  it("shows custom empty message when no options match", () => {
    render(
      <Combobox aria-label="Search">
        <ComboboxInput />
        <ComboboxList emptyMessage="Nothing to see here...">
          <ComboboxOption value="a">One</ComboboxOption>
        </ComboboxList>
      </Combobox>
    )
    const input = screen.getByRole("combobox", { name: "Search" })
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: "zzz" } })
    expect(screen.getByText("Nothing to see here...")).toBeInTheDocument()
  })
})

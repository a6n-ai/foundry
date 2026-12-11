// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { Radio, RadioGroup, RadioGroupItem, useRadio } from "./radio"

beforeAll(() => {
  Element.prototype.getAnimations = () => []
})

afterEach(cleanup)

describe("admin Radio", () => {
  it("renders fieldset legend and updates via onChange", () => {
    function Demo() {
      const [val, setVal] = useState("one")
      return (
        <RadioGroup label="Plan" value={val} onChange={setVal}>
          <RadioGroupItem value="one">Starter</RadioGroupItem>
          <RadioGroupItem value="two">Pro</RadioGroupItem>
        </RadioGroup>
      )
    }
    render(<Demo />)
    expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeInTheDocument()
    fireEvent.click(screen.getByText("Pro"))
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveAttribute("aria-checked", "true")
  })

  it("supports standalone Radio and useRadio", () => {
    function Headless() {
      const { component } = useRadio({ value: "a" })
      return (
        <>
          <RadioGroup aria-label="Headless" defaultValue="a">
            <label>
              <span>Alpha</span>
              {component}
            </label>
          </RadioGroup>
          <Radio aria-label="Standalone" checked onChange={() => {}} value="x" />
        </>
      )
    }
    render(<Headless />)
    expect(screen.getByRole("radio", { name: "Alpha" })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("radio", { name: "Standalone" })).toBeChecked()
  })
})

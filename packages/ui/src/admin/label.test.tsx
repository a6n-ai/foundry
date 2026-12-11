// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Label } from "./label"

afterEach(cleanup)

describe("admin Label", () => {
  it("renders value prop and wraps child control when both value and children are passed", () => {
    render(
      <>
        <Label id="l1" value="Email Address" withInput />
        <Label value="Region">
          <input aria-label="Region" />
        </Label>
      </>
    )
    expect(screen.getByText("Email Address").closest("label")).toHaveAttribute("data-with-input", "true")
    expect(screen.getByText("Region")).toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "Region" })).toBeInTheDocument()
  })
})

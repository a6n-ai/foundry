// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { DestructiveConfirmationInput } from "./destructive-confirmation-input"

afterEach(cleanup)

describe("DestructiveConfirmationInput", () => {
  it("labels input with exact verification phrase and disables translation/autocorrect", () => {
    render(
      <DestructiveConfirmationInput
        value="next-year"
        onChange={() => {}}
        verificationLabel="project name"
        verificationPhrase="next-year-boilerplate"
        error="The project name must match exactly."
      />
    )

    const input = screen.getByRole("textbox")
    expect(input).toHaveAccessibleName('To confirm, type the project name “next-year-boilerplate”')
    expect(input).toHaveAttribute("translate", "no")
    expect(input).toHaveAttribute("lang", "zxx")
    expect(input).toHaveAttribute("dir", "ltr")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByRole("alert")).toHaveTextContent("The project name must match exactly.")
  })
})

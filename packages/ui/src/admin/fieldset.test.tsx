// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  Fieldset,
  FieldsetContent,
  FieldsetFooter,
  FieldsetFooterAction,
  FieldsetFooterActions,
  FieldsetFooterStatus,
  FieldsetSubtitle,
  FieldsetTitle,
} from "./fieldset"

afterEach(cleanup)

describe("Fieldset", () => {
  it("renders sections, a title with a hairline over the body and a footer", () => {
    const { container } = render(
      <Fieldset>
        <FieldsetContent>
          <FieldsetTitle>Account Settings</FieldsetTitle>
          <FieldsetSubtitle>Manage your preferences</FieldsetSubtitle>
          <input aria-label="Name" />
        </FieldsetContent>
        <FieldsetContent>
          <FieldsetSubtitle>Second section</FieldsetSubtitle>
        </FieldsetContent>
        <FieldsetFooter>
          <FieldsetFooterStatus>Last updated</FieldsetFooterStatus>
          <FieldsetFooterActions>
            <FieldsetFooterAction variant="secondary">Decline</FieldsetFooterAction>
            <FieldsetFooterAction>Accept</FieldsetFooterAction>
          </FieldsetFooterActions>
        </FieldsetFooter>
      </Fieldset>
    )
    expect(screen.getByRole("heading", { name: "Account Settings" })).toBeInTheDocument()
    expect(screen.getByText("Second section")).toBeInTheDocument()
    const headers = container.querySelectorAll('[data-slot="card-header"]')
    expect(headers[0]).toHaveClass("border-b")
    expect(headers[1]).not.toHaveClass("border-b")
    const footer = container.querySelector('[data-slot="card-footer"]')!
    expect(footer.firstElementChild).toHaveTextContent("Last updated")
    expect(footer.lastElementChild).toHaveTextContent("DeclineAccept")
    expect(screen.getByRole("button", { name: "Decline" })).toHaveAttribute("data-variant", "outline")
    expect(screen.getByRole("button", { name: "Accept" })).toHaveAttribute("type", "button")
  })

  it("disables the controls of a disabled section", () => {
    render(
      <Fieldset>
        <FieldsetContent disabled>
          <input aria-label="Name" />
        </FieldsetContent>
      </Fieldset>
    )
    expect(screen.getByRole("textbox")).toBeDisabled()
  })

  it("says the state of an error card in words, not only colour", () => {
    render(
      <Fieldset type="error">
        <FieldsetContent>
          <FieldsetTitle>Payment Failed</FieldsetTitle>
        </FieldsetContent>
      </Fieldset>
    )
    expect(screen.getByRole("heading", { name: /^Error:\s*Payment Failed$/ })).toBeInTheDocument()
  })
})

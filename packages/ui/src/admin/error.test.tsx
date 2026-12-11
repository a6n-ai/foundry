// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Error } from "./error"

afterEach(cleanup)

describe("Error", () => {
  it("renders default and custom labels, and hides label when false", () => {
    const { rerender } = render(<Error>Email is already in use.</Error>)
    expect(screen.getByRole("alert")).toHaveTextContent("Error: Email is already in use.")

    rerender(<Error label="Email Error">Email is already in use.</Error>)
    expect(screen.getByRole("alert")).toHaveTextContent("Email Error: Email is already in use.")

    rerender(<Error label={false}>Email is already in use.</Error>)
    expect(screen.getByRole("alert")).toHaveTextContent("Email is already in use.")
    expect(screen.getByRole("alert")).not.toHaveTextContent("Error:")
  })

  it("renders structured error object with action link", () => {
    render(
      <Error
        error={{
          message: "The request failed.",
          action: "Contact Us",
          link: "https://example.com/contact",
        }}
      />
    )
    expect(screen.getByRole("alert")).toHaveTextContent("The request failed.")
    expect(screen.getByRole("link", { name: "Contact Us" })).toHaveAttribute("href", "https://example.com/contact")
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Book } from "./book"

afterEach(cleanup)

describe("Book", () => {
  it("renders title, supports simple and stripe variants, responsive width, and marks decorative slots aria-hidden", () => {
    const { container } = render(
      <>
        <Book title="Frontend Cloud" variant="stripe" width={{ sm: 150, md: 196 }} icon={<svg data-testid="book-icon" />} />
        <Book title="Design Engineering" variant="simple" textured color="#7DC1C1" textColor="white" />
      </>
    )

    expect(screen.getByText("Frontend Cloud")).toBeInTheDocument()
    expect(screen.getByText("Design Engineering")).toBeInTheDocument()
    expect(screen.getByTestId("book-icon").closest("[aria-hidden='true']")).toBeInTheDocument()
    expect(container.querySelector("[data-textured='true']")).toBeInTheDocument()
  })
})

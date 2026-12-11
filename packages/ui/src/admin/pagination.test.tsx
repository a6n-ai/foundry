// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Pagination } from "./pagination"

afterEach(cleanup)

describe("Pagination", () => {
  it("renders previous and next sibling links and hides missing slot", () => {
    const { rerender } = render(
      <Pagination
        previous={{ title: "Home", href: "/" }}
        next={{ title: "Introduction", href: "/intro" }}
      />
    )

    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Go to previous page: Home" })).toHaveAttribute("href", "/")
    expect(screen.getByRole("link", { name: "Go to next page: Introduction" })).toHaveAttribute("href", "/intro")

    rerender(<Pagination next={{ title: "Introduction", href: "/intro" }} />)
    expect(screen.queryByRole("link", { name: /previous/i })).toBeNull()
    expect(screen.getByRole("link", { name: "Go to next page: Introduction" })).toBeInTheDocument()
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Pager } from "./pager"
import { ConsoleRouterProvider, type ConsoleSearch } from "./router"
import { createMemoryConsoleRouter } from "./testing"

afterEach(cleanup)

const show = (page: number, hasNext: boolean, search: ConsoleSearch = {}) =>
  render(
    <ConsoleRouterProvider router={createMemoryConsoleRouter({ pathname: "/inquiries", search: page > 1 ? { ...search, page } : search })}>
      <Pager page={page} hasNext={hasNext} />
    </ConsoleRouterProvider>,
  )

describe("Pager", () => {
  it("page 1 has no Previous", () => {
    show(1, true)
    expect(screen.queryByRole("link", { name: /Previous/ })).toBeNull()
    expect(screen.getByRole("link", { name: /Next/ })).toHaveAttribute("href", "/inquiries?page=2")
  })

  it("Previous from page 2 drops page", () => {
    show(2, true)
    expect(screen.getByRole("link", { name: /Previous/ })).toHaveAttribute("href", "/inquiries")
  })

  it("no Next when hasNext is false", () => {
    show(2, false)
    expect(screen.queryByRole("link", { name: /Next/ })).toBeNull()
  })
})

const counted = (page: number, pages: number) => {
  const router = createMemoryConsoleRouter({ pathname: "/orders", search: page > 1 ? { q: "a", page } : { q: "a" } })
  render(
    <ConsoleRouterProvider router={router}>
      <Pager page={page} pages={pages} />
    </ConsoleRouterProvider>,
  )
  return router
}

describe("Pager with a page count", () => {
  it("says where you are and links the first, last and nearby pages", () => {
    counted(5, 12)
    expect(screen.getByText("Page 5 of 12")).toBeInTheDocument()
    const links = screen.getAllByRole("link", { name: /^Page \d+$/ }).map((a) => a.textContent)
    expect(links).toEqual(["1", "4", "5", "6", "12"])
    expect(screen.getByRole("link", { name: "Page 5" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "Page 6" })).toHaveAttribute("href", "/orders?q=a&page=6")
    expect(screen.getByRole("link", { name: /Next/ })).toHaveAttribute("href", "/orders?q=a&page=6")
  })

  it("shows a lone skipped page instead of a gap", () => {
    counted(4, 7)
    expect(screen.getAllByRole("link", { name: /^Page \d+$/ }).map((a) => a.textContent)).toEqual(["1", "2", "3", "4", "5", "6", "7"])
  })

  it("goes to the page typed, kept inside the range", () => {
    const router = counted(2, 12)
    const box = screen.getByRole("spinbutton", { name: "Go to page" })
    for (const typed of ["9", "40", "0", ""]) {
      fireEvent.change(box, { target: { value: typed } })
      fireEvent.submit(box.closest("form")!)
    }
    expect(router.calls.map((c) => c.search)).toEqual([{ q: "a", page: "9" }, { q: "a", page: "12" }, { q: "a" }])
  })

  it("draws nothing for a single page", () => {
    counted(1, 1)
    expect(screen.queryByRole("navigation")).toBeNull()
  })
})

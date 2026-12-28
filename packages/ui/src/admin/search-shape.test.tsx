// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { SearchInput } from "./search-input"
import { SearchInput as ToolbarSearch } from "./toolbar"

afterEach(cleanup)

// Search and filter are pills; buttons and other fields keep the control radius.
describe("admin search boxes", () => {
  it.each([
    ["SearchInput", <SearchInput aria-label="Search" />],
    ["Toolbar's SearchInput", <ToolbarSearch value="" onChange={() => {}} />],
  ])("%s is a pill", (_, box) => {
    render(box)
    const frame = screen.getByRole("searchbox").closest('[data-slot="input-group"], [data-slot="clearable-input"]')
    expect(frame?.className).toContain("rounded-(--ui-radius-badge)")
    expect(frame?.className).not.toContain("rounded-(--ui-radius-control)")
  })
})

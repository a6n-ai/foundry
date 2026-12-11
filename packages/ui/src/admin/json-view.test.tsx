// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { JsonView, makeJsonViewHighlightPattern } from "./json-view"

afterEach(cleanup)

describe("JsonView", () => {
  it("respects defaultExpandDepth, toggles nested nodes via keyboard, and highlights matches", () => {
    const data = {
      request: { method: "GET", status: 200 },
      message: "Deployment request failed",
    }
    const pattern = makeJsonViewHighlightPattern(["request", "failed"])
    render(<JsonView data={data} defaultExpandDepth={1} highlightPattern={pattern} />)

    const tree = screen.getByRole("tree", { name: "JSON" })
    expect(tree).toBeInTheDocument()
    expect(screen.queryByText('"GET"')).not.toBeInTheDocument()
    expect(document.querySelectorAll("mark").length).toBeGreaterThanOrEqual(2)

    const requestBtn = screen.getByRole("button", { name: "Toggle request" })
    fireEvent.click(requestBtn)
    expect(screen.getByText('"GET"')).toBeInTheDocument()

    const rootItem = screen.getAllByRole("treeitem")[0]
    rootItem.focus()
    fireEvent.keyDown(rootItem, { key: "Enter" })
    expect(rootItem).toHaveAttribute("aria-expanded", "false")
  })
})

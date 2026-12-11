// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { Collapse, CollapseGroup } from "./collapse"

beforeAll(() => {
  Element.prototype.getAnimations = () => []
})

afterEach(cleanup)

describe("admin Collapse", () => {
  it("acts as single-open accordion inside CollapseGroup unless multiple is set", () => {
    render(
      <CollapseGroup>
        <Collapse title="Question A">Answer A</Collapse>
        <Collapse defaultExpanded title="Question B">
          Answer B
        </Collapse>
      </CollapseGroup>
    )
    expect(screen.getByText("Answer B")).toBeVisible()
    expect(screen.getByText("Answer A", { exact: false })).not.toBeVisible()

    fireEvent.click(screen.getByRole("button", { name: "Question A" }))
    expect(screen.getByText("Answer A")).toBeVisible()
    expect(screen.getByText("Answer B", { exact: false })).not.toBeVisible()
  })

  it("allows multiple panels open when CollapseGroup multiple is true", () => {
    render(
      <CollapseGroup multiple>
        <Collapse title="One">Body 1</Collapse>
        <Collapse title="Two">Body 2</Collapse>
      </CollapseGroup>
    )
    fireEvent.click(screen.getByRole("button", { name: "One" }))
    fireEvent.click(screen.getByRole("button", { name: "Two" }))
    expect(screen.getByText("Body 1")).toBeVisible()
    expect(screen.getByText("Body 2")).toBeVisible()
  })
})

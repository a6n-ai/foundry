// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Description, DescriptionList } from "./description"

afterEach(cleanup)

describe("Description", () => {
  it("renders a term and its value inside one list", () => {
    const { container } = render(
      <DescriptionList>
        <Description title="Region" content="Mumbai" />
        <Description title="Plan" content={null} />
        <Description title="Retries" content={0} />
      </DescriptionList>
    )
    expect(container.querySelectorAll("dl")).toHaveLength(1)
    expect([...container.querySelectorAll("dt")].map((n) => n.textContent)).toEqual(["Region", "Plan", "Retries"])
    expect([...container.querySelectorAll("dd")].map((n) => n.textContent)).toEqual(["Mumbai", "—", "0"])
  })

  it("makes its own list when alone and offers the tooltip from a named control", () => {
    const { container } = render(<Description title="Section Title" content="Data" tooltip="What this is." />)
    expect(container.querySelector("dl dt")).toHaveTextContent("Section Title")
    expect(screen.getByRole("button", { name: "About Section Title" })).toBeInTheDocument()
  })
})

describe("DescriptionList rows", () => {
  it("puts an action beside the value", () => {
    render(
      <DescriptionList layout="rows">
        <Description title="Start" content="Jan 4" action={<button>Change start date</button>} />
      </DescriptionList>,
    )
    expect(screen.getByRole("definition")).toContainElement(screen.getByRole("button", { name: "Change start date" }))
  })

  it("keeps the action beside a long value", () => {
    render(
      <DescriptionList layout="rows">
        <Description title="Eating days" content="Monday, Tuesday, Wednesday" action={<button>Edit</button>} />
      </DescriptionList>,
    )
    expect(screen.getByRole("definition")).not.toHaveClass("flex-wrap")
    expect(screen.getByText("Monday, Tuesday, Wednesday")).toHaveClass("flex-1", "min-w-0")
  })

  it("marks the list layout", () => {
    const { container } = render(
      <DescriptionList layout="rows">
        <Description title="Plan" content="Veg" />
      </DescriptionList>,
    )
    expect(container.querySelector("dl")).toHaveAttribute("data-layout", "rows")
  })
})

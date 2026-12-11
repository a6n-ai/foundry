// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Entity, EntityContent, EntityList } from "./entity"

afterEach(cleanup)

describe("Entity", () => {
  it("renders a list of rows with title and description", () => {
    const { container } = render(
      <EntityList>
        <Entity right={<button>Decline</button>}>
          <EntityContent title="GitHub Desktop" description="Last used just now" />
        </Entity>
      </EntityList>
    )
    expect(container.querySelector("ul > li")).toHaveTextContent("GitHub Desktop")
    expect(screen.getByText("Last used just now")).toBeVisible()
    expect(screen.getByText("GitHub Desktop")).toHaveClass("truncate")
    expect(screen.getByText("GitHub Desktop").parentElement).toHaveClass("min-w-0")
  })

  it("stretches the link over the row and keeps the controls above it", () => {
    render(
      <Entity link={<a href="/x" aria-label="Open x" />} right={<button>Remove</button>}>
        <EntityContent title="x" />
      </Entity>
    )
    expect(screen.getByRole("link", { name: "Open x" })).toHaveClass("absolute", "inset-0")
    expect(screen.getByRole("button", { name: "Remove" }).parentElement).toHaveClass("relative")
  })

  it("is a plain div outside a list", () => {
    const { container } = render(<Entity>row</Entity>)
    expect(container.querySelector('[data-slot="entity"]')?.tagName).toBe("DIV")
  })
})

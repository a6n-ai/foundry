// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { InboxIcon } from "lucide-react"
import { EmptyState, EmptyStateIcon } from "./empty-state"

afterEach(cleanup)

describe("EmptyState", () => {
  it("shows title, description and action with a lucide icon", () => {
    const { container } = render(<EmptyState icon={InboxIcon} title="No Mail" description="Nothing yet." action={<button>Add Mail</button>} />)
    expect(screen.getByText("No Mail")).toBeInTheDocument()
    expect(screen.getByText("Nothing yet.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Add Mail" })).toBeInTheDocument()
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("takes an icon element and children as actions", () => {
    render(
      <EmptyState icon={<EmptyStateIcon icon={<svg data-testid="art" />} />} title="Title">
        <button>Create Project</button>
        <a href="/docs">Learn more</a>
      </EmptyState>
    )
    expect(screen.getByTestId("art").parentElement).toHaveAttribute("aria-hidden", "true")
    expect(screen.getByRole("button", { name: "Create Project" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Learn more" })).toBeInTheDocument()
  })
})

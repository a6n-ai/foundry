// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { ErrorCard } from "./error-card"

afterEach(cleanup)

describe("ErrorCard", () => {
  it("renders as an alert with title, message, and optional action", () => {
    render(
      <ErrorCard
        title="No credits left"
        message="Upgrade your plan to continue running deployments."
        action={<button type="button">Upgrade</button>}
      />
    )
    const alert = screen.getByRole("alert")
    expect(alert).toHaveTextContent("Error: No credits left")
    expect(alert).toHaveTextContent("Upgrade your plan to continue running deployments.")
    expect(screen.getByRole("button", { name: "Upgrade" })).toBeInTheDocument()
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ProjectBanner } from "./project-banner"

afterEach(cleanup)

describe("ProjectBanner", () => {
  it("renders alert role for error variant and triggers callToAction button", () => {
    const onClick = vi.fn()
    render(
      <ProjectBanner
        variant="error"
        label="Payment failed, update credit card information."
        callToAction={{ label: "Update Payment Method", onClick }}
      />
    )

    expect(screen.getByRole("alert")).toHaveTextContent("Payment failed, update credit card information.")
    fireEvent.click(screen.getByRole("button", { name: "Update Payment Method" }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("renders link callToAction when href is provided", () => {
    render(
      <ProjectBanner
        variant="success"
        label="Attack Challenge Mode is enabled."
        callToAction={{ label: "Disable", href: "/settings/security" }}
      />
    )
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Disable" })).toHaveAttribute("href", "/settings/security")
  })
})

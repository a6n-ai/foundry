// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Badge, badgeVariants } from "./badge"

afterEach(cleanup)

describe("admin Badge", () => {
  it("maps Geist variants and contrast to semantic tone badges with icon support", () => {
    render(
      <Badge variant="green" contrast="low" size="lg" icon={<svg data-testid="shield" />}>
        Healthy
      </Badge>
    )
    const label = screen.getByText("Healthy")
    const badge = label.closest('[data-slot="badge"]')!
    // No success token in the themes: foreground badge, told apart by its icon.
    expect(badge).toHaveAttribute("data-variant", "outline")
    expect(badge).toHaveAttribute("data-geist-variant", "green")
    expect(badge).toHaveAttribute("data-contrast", "low")
    expect(badge).toHaveClass("h-6", "transition-none")
    expect(screen.getByTestId("shield")).toHaveAttribute("data-slot", "icon")
  })

  it("gives status colours without a theme token an icon", () => {
    render(<Badge variant="amber">Degraded</Badge>)
    const badge = screen.getByText("Degraded").closest('[data-slot="badge"]')!
    expect(badge).toHaveAttribute("data-variant", "outline")
    expect(badge.querySelector('svg[data-slot="icon"]')).toHaveAttribute("aria-hidden", "true")
  })

  it("supports badgeVariants for pill links", () => {
    render(
      <a href="#pill" className={badgeVariants({ variant: "pill", size: "sm" })}>
        Link pill
      </a>
    )
    expect(screen.getByRole("link", { name: "Link pill" })).toHaveClass("rounded-full", "h-4.5")
  })
})

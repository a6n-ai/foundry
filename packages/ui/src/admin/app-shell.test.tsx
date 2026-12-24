// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, within } from "@testing-library/react"
import type { ComponentProps } from "react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { AppShell } from "./app-shell"
import type { NavGroup } from "./nav"
import { PageHeader } from "./page-header"
import { ConsoleRouterProvider } from "./router"
import { createMemoryConsoleRouter } from "./testing"

afterEach(cleanup)

const nav: NavGroup[] = [
  { items: [{ label: "Inquiries", to: "/inquiries", badge: "7" }] },
  { label: "Admin", items: [{ label: "Team", to: "/team" }] },
]

function shell(pathname: string) {
  render(
    <ConsoleRouterProvider router={createMemoryConsoleRouter({ pathname })}>
      <AppShell appName="a6n CRM" brand="Brand" nav={nav} userMenu={<div />}>
        <p>content</p>
      </AppShell>
    </ConsoleRouterProvider>,
  )
}

describe("AppShell", () => {
  it("marks the active item", () => {
    shell("/team")
    expect(screen.getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: /Inquiries/ })).not.toHaveAttribute("aria-current")
  })

  it("renders badge and group label", () => {
    shell("/")
    expect(screen.getByText("7")).toBeInTheDocument()
    expect(screen.getByText("Admin")).toBeInTheDocument()
  })
  it("wraps the primary nav in a labelled landmark", () => {
    shell("/team")
    const nav = screen.getByRole("navigation", { name: "Primary" })
    expect(within(nav).getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page")
  })
  it("puts a skip link first that targets the main content", () => {
    shell("/")
    const [first] = screen.getAllByRole("link")
    expect(first).toHaveAccessibleName("Skip to content")
    expect(first).toHaveAttribute("href", "#console-main")
    expect(document.getElementById("console-main")?.tagName).toBe("MAIN")
  })
})

describe("AppShell sections", () => {
  const sectioned: NavGroup[] = [
    { items: [{ label: "Home", to: "/home" }] },
    { items: [{ label: "Settings", to: "/settings", children: [{ label: "General", to: "/settings", exact: true }, { label: "Members", to: "/settings/members" }] }] },
  ]
  const at = (pathname: string, groups = sectioned, extra: Partial<ComponentProps<typeof AppShell>> = {}) =>
    render(
      <ConsoleRouterProvider router={createMemoryConsoleRouter({ pathname })}>
        <AppShell appName="App" brand="Brand" nav={groups} userMenu={<div />} {...extra}>
          <PageHeader crumbs={[{ label: "Members" }]} />
        </AppShell>
      </ConsoleRouterProvider>,
    )
  const menu = () => screen.getByRole("navigation", { name: "Primary" })

  it("drills into a section: its pages and a way back, not the main menu", () => {
    at("/settings/members")
    expect(within(menu()).getByRole("link", { name: "Members" })).toHaveAttribute("aria-current", "page")
    expect(within(menu()).getByRole("link", { name: "General" })).not.toHaveAttribute("aria-current")
    expect(within(menu()).getByRole("link", { name: "Settings, back to menu" })).toHaveAttribute("href", "/home")
    expect(within(menu()).queryByRole("link", { name: "Home" })).toBeNull()
  })

  it("shows the section once outside it, linked to its first page", () => {
    at("/home")
    expect(within(menu()).getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings")
    expect(within(menu()).queryByRole("link", { name: "Members" })).toBeNull()
  })

  it("does not drill into a section with a single page", () => {
    at("/settings", [{ items: [{ label: "Settings", to: "/settings", children: [{ label: "General", to: "/settings" }] }] }])
    expect(within(menu()).getByRole("link", { name: "Settings" })).toHaveAttribute("aria-current", "page")
  })

  it("starts the breadcrumbs with the scope", () => {
    at("/settings/members", sectioned, { scope: "Demo" })
    expect(within(screen.getByRole("navigation", { name: /breadcrumb/i })).getByText("Demo")).toBeInTheDocument()
  })

  it("can inset the page panel", () => {
    at("/home", sectioned, { variant: "inset" })
    expect(document.querySelector('[data-slot="sidebar"][data-variant="inset"]')).not.toBeNull()
  })
})

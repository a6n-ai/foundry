// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AppShell } from "../app-shell"
import { ConsoleRouterProvider } from "../router"
import { createMemoryConsoleRouter } from "../testing"
import { OrganizationFrame } from "./frame"

afterEach(cleanup)

describe("OrganizationFrame", () => {
  it("frame marks the current tab and omits hidden ones", () => {
    render(
      <ConsoleRouterProvider router={createMemoryConsoleRouter({ pathname: "/organization/members" })}>
        <AppShell appName="App" brand="Brand" nav={[]} userMenu={null}>
          <OrganizationFrame
            tabs={[
              { to: "/organization", label: "Details" },
              { to: "/organization/members", label: "Members" },
              { to: "/organization/roles", label: "Roles", hidden: true },
            ]}
          >
            <p>body</p>
          </OrganizationFrame>
        </AppShell>
      </ConsoleRouterProvider>,
    )
    const tabs = within(screen.getByRole("navigation", { name: "Organization" }))
    expect(tabs.getByRole("link", { name: "Members" })).toHaveAttribute("aria-current", "page")
    expect(tabs.getByRole("link", { name: "Details" })).not.toHaveAttribute("aria-current")
    expect(tabs.queryByRole("link", { name: "Roles" })).not.toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 1, name: "Members" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Organization" })).toHaveAttribute("href", "/organization")
    expect(screen.getByText("body")).toBeInTheDocument()
  })
})

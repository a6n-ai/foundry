// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AppShell } from "./app-shell"
import { PageHeader, PageTitle } from "./page-header"
import { ConsoleRouterProvider } from "./router"
import { createMemoryConsoleRouter } from "./testing"

afterEach(cleanup)

describe("PageHeader", () => {
  it("sets document.title", () => {
    render(
      <ConsoleRouterProvider router={createMemoryConsoleRouter()}>
        <AppShell appName="a6n CRM" brand="Brand" nav={[]} userMenu={null}>
          <PageHeader crumbs={[{ label: "Inquiries", to: "/inquiries" }, { label: "Acme" }]} />
        </AppShell>
      </ConsoleRouterProvider>,
    )
    expect(document.title).toBe("Acme · a6n CRM")
    expect(screen.getByRole("link", { name: "Inquiries" })).toHaveAttribute("href", "/inquiries")
  })
})

describe("PageTitle", () => {
  it("renders the heading and actions with no app shell around it", () => {
    render(<PageTitle title="Asha Rao" actions={<button>Activate</button>} />)
    expect(screen.getByRole("heading", { level: 1, name: "Asha Rao" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Activate" })).toBeInTheDocument()
  })
})

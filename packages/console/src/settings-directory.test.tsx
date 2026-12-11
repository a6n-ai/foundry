// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { UsersIcon } from "lucide-react"
import { afterEach, describe, expect, it } from "vitest"
import { ConsoleRouterProvider } from "./router"
import { SettingsDirectory, type DirectoryGroup } from "./settings-directory"
import { createMemoryConsoleRouter } from "./testing"

afterEach(cleanup)

const item = (label: string, description: string, hidden?: boolean) =>
  ({ label, description, to: `/${label.toLowerCase()}`, icon: UsersIcon, tone: "gray", hidden }) as const

const groups: DirectoryGroup[] = [
  { title: "People", items: [item("Members", "Who can sign in"), item("Secret", "Owner only", true)] },
  { title: "Money", items: [item("Billing", "Plans and invoices")] },
]

function setup() {
  render(
    <ConsoleRouterProvider router={createMemoryConsoleRouter()}>
      <SettingsDirectory groups={groups} search="Search settings" />
    </ConsoleRouterProvider>,
  )
  return (value: string) => fireEvent.change(screen.getByRole("searchbox", { name: "Search settings" }), { target: { value } })
}

describe("SettingsDirectory", () => {
  it("search filters rows and drops empty groups", () => {
    const type = setup()
    expect(screen.getByRole("link", { name: /Billing/ })).toHaveAttribute("href", "/billing")
    type("sign in")
    expect(screen.getByRole("link", { name: /Members/ })).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /Billing/ })).not.toBeInTheDocument()
    expect(screen.queryByRole("region", { name: "Money" })).not.toBeInTheDocument()
  })

  it("hidden items never render", () => {
    const type = setup()
    expect(screen.queryByText("Secret")).not.toBeInTheDocument()
    type("secret")
    expect(screen.queryByText("Secret")).not.toBeInTheDocument()
  })

  it("no match shows Nothing matches", () => {
    const type = setup()
    type("zzz")
    expect(screen.getByText("Nothing matches")).toBeInTheDocument()
    expect(screen.getByText('No entry matches "zzz".')).toBeInTheDocument()
  })
})

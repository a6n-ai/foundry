// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import type { PluginMeta } from "@foundry/commons/plugin"
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { PuzzleIcon } from "lucide-react"
import { afterEach, expect, it, vi } from "vitest"
import { NavigationProvider, type NavigationAdapter } from "./navigation"
import { PluginMarketplace, type SetPluginInstalled } from "./plugin-marketplace"

afterEach(cleanup)

const refresh = vi.fn()
const adapter: NavigationAdapter = {
  Link: ({ prefetch: _p, replace: _r, scroll: _s, ...rest }) => <a {...rest} />,
  useRouter: () => ({ push() {}, replace() {}, back() {}, refresh }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}
const plugins: PluginMeta[] = [
  { id: "cash", label: "Cash", description: "Pay at the door", icon: PuzzleIcon, category: "Payments", settingsHref: "/cash" },
  { id: "pixel", label: "Pixel", description: "Track ads", icon: PuzzleIcon, category: "Marketing", settingsHref: "/pixel" },
]
const show = (setInstalled?: SetPluginInstalled, ownPage?: string[]) =>
  render(
    <NavigationProvider adapter={adapter}>
      <PluginMarketplace plugins={plugins} statuses={{ cash: { installed: true, statusLabel: "On" } }} setInstalled={setInstalled} ownPage={ownPage} />
    </NavigationProvider>,
  )

it("shelves what is installed first, and links each card to its own page", () => {
  show()
  const installed = within(screen.getByRole("region", { name: "Installed" }))
  expect(installed.getByText("On")).toBeInTheDocument()
  expect(installed.getByRole("link", { name: "Open Cash" })).toHaveAttribute("href", "/cash")
  expect(within(screen.getByRole("region", { name: "Available" })).getByRole("link", { name: "Set up Pixel" })).toHaveAttribute("href", "/pixel")
})

it("filters by a category the app has, and by search", () => {
  show()
  expect(screen.queryByRole("button", { name: "Operations" })).not.toBeInTheDocument()
  fireEvent.click(screen.getByText("Marketing", { selector: "button" }))
  expect(screen.getByText("Pixel")).toBeInTheDocument()
  expect(screen.queryByText("Cash")).not.toBeInTheDocument()
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } })
  fireEvent.click(screen.getByRole("button", { name: "Show all plugins" }))
  expect(screen.getByText("Cash")).toBeInTheDocument()
})

it("installs in place when the app allows it, and keeps the page as it was when refused", async () => {
  const setInstalled = vi.fn<SetPluginInstalled>().mockResolvedValueOnce({ error: "Install Google first" }).mockResolvedValueOnce({})
  show(setInstalled)
  fireEvent.click(screen.getByRole("button", { name: "Install" }))
  await waitFor(() => expect(setInstalled).toHaveBeenCalledWith("pixel", true))
  expect(refresh).not.toHaveBeenCalled()
  await waitFor(() => expect(screen.getByRole("button", { name: "Install" })).toBeEnabled())
  fireEvent.click(screen.getByRole("button", { name: "Install" }))
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce())
})

it("offers no install or removal for a plugin switched on from its own page", () => {
  show(vi.fn<SetPluginInstalled>(), ["cash"])
  expect(screen.queryByRole("button", { name: "More for Cash" })).not.toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Open Cash" })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Install" })).toBeInTheDocument()
})

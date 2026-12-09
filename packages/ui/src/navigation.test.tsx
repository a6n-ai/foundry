// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  Link,
  NavigationProvider,
  usePathname,
  useRouter,
  useSearchParams,
  type NavigationAdapter,
} from "./navigation"

afterEach(cleanup)

function fakeAdapter() {
  const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }
  const adapter: NavigationAdapter = {
    Link: ({ href, prefetch: _prefetch, replace: _replace, scroll: _scroll, ...rest }) => (
      <a data-fake="link" href={`/fake${href}`} {...rest} />
    ),
    useRouter: () => router,
    usePathname: () => "/here",
    useSearchParams: () => new URLSearchParams("q=1"),
  }
  return { adapter, router }
}

function Probe() {
  const router = useRouter()
  return (
    <>
      <p data-testid="path">{usePathname()}</p>
      <p data-testid="search">{useSearchParams().get("q")}</p>
      <button onClick={() => router.push("/next", { scroll: false })}>push</button>
      <button onClick={() => router.refresh()}>refresh</button>
      <Link href="/a?b=1">go</Link>
    </>
  )
}

describe("navigation", () => {
  it("throws when the provider is missing", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow("NavigationProvider is missing")
    spy.mockRestore()
  })

  it("forwards hooks, router and Link to the adapter", () => {
    const { adapter, router } = fakeAdapter()
    render(
      <NavigationProvider adapter={adapter}>
        <Probe />
      </NavigationProvider>,
    )
    expect(screen.getByTestId("path")).toHaveTextContent("/here")
    expect(screen.getByTestId("search")).toHaveTextContent("1")
    expect(screen.getByRole("link", { name: "go" })).toHaveAttribute("href", "/fake/a?b=1")
    fireEvent.click(screen.getByText("push"))
    expect(router.push).toHaveBeenCalledWith("/next", { scroll: false })
    fireEvent.click(screen.getByText("refresh"))
    expect(router.refresh).toHaveBeenCalledTimes(1)
  })

  it("shares one context across module copies", async () => {
    const copy1 = await import("./navigation")
    vi.resetModules()
    const copy2 = await import("./navigation")
    expect(copy2).not.toBe(copy1)
    const { adapter } = fakeAdapter()
    function FromCopy2() {
      return <p data-testid="c2">{copy2.usePathname()}</p>
    }
    render(
      <copy1.NavigationProvider adapter={adapter}>
        <FromCopy2 />
      </copy1.NavigationProvider>,
    )
    expect(screen.getByTestId("c2")).toHaveTextContent("/here")
  })
})

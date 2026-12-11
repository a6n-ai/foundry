// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import {
  decodeDateRangeValue,
  encodeDateRangeValue,
  FilterParamsBar,
  useFilterParam,
  type BooleanFilterParam,
  type DateRangePreset,
  type FilterParam,
} from "./filter-params"
import { ConsoleRouterProvider } from "./router"
import { createMemoryConsoleRouter } from "./testing"

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
  Element.prototype.getAnimations = () => []
  Element.prototype.scrollIntoView = function () {}
  Element.prototype.checkVisibility = () => true
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList
  document.elementFromPoint = () => null
  document.elementsFromPoint = () => []
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent: "[popover][data-open] { display: block !important }",
    })
  )
})

afterEach(() => {
  window.history.replaceState(null, "", "/")
  cleanup()
})

const branchFilter: FilterParam<string> = {
  key: "Branch",
  type: "select",
  options: ["main", "canary"],
  label: (v) => v ?? "All Branches",
  encode: (v) => ({ deploymentBranch: v }),
  decode: ({ deploymentBranch }) =>
    deploymentBranch === "main" || deploymentBranch === "canary"
      ? deploymentBranch
      : undefined,
}

const pinnedFilter: BooleanFilterParam = {
  key: "Pinned",
  type: "boolean",
  description: "Only pinned items",
  label: () => "Pinned",
  encode: (v) => ({ pinned: v ? "true" : undefined }),
  decode: (p) => (p.pinned === "true" ? true : undefined),
}

describe("FilterParamsBar", () => {
  it("adds select and boolean filters into URL state and removes them cleanly", async () => {
    function Demo() {
      const [branch] = useFilterParam(branchFilter)
      return (
        <div>
          <FilterParamsBar params={[branchFilter, pinnedFilter]} />
          <div data-testid="selected-branch">{branch ?? "none"}</div>
        </div>
      )
    }

    render(<Demo />)
    expect(screen.getByTestId("selected-branch")).toHaveTextContent("none")

    fireEvent.click(screen.getByRole("button", { name: "Add Filter" }))
    fireEvent.click(await screen.findByRole("button", { name: "Branch" }))
    fireEvent.click(await screen.findByRole("button", { name: "canary" }))

    await waitFor(() => {
      expect(screen.getByTestId("selected-branch")).toHaveTextContent("canary")
      expect(window.location.search).toContain("deploymentBranch=canary")
    })

    fireEvent.click(screen.getByRole("button", { name: "Remove Branch filter" }))
    await waitFor(() => {
      expect(screen.getByTestId("selected-branch")).toHaveTextContent("none")
    })
  })

  it("with a router, writes only the changed keys and leaves other types alone", () => {
    const search = { page: 2, archived: true, sort: { by: "name" }, deploymentBranch: "main" }
    const router = createMemoryConsoleRouter({ search })
    function Demo() {
      const [, setBranch] = useFilterParam(branchFilter)
      return <button onClick={() => setBranch("canary")}>canary</button>
    }
    render(
      <ConsoleRouterProvider router={router}>
        <Demo />
      </ConsoleRouterProvider>
    )
    fireEvent.click(screen.getByRole("button", { name: "canary" }))

    const update = router.calls[0].search
    const result = typeof update === "function" ? update({ ...search, added: 1 }) : update
    expect(result).toEqual({ ...search, added: 1, deploymentBranch: "canary" })
  })

  it("reads a custom YYYY-MM-DD range as local days, to the end of the last one", () => {
    const decoded = decodeDateRangeValue("2026-03-05..2026-03-07")
    const parts = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]
    expect(parts(decoded!.from)).toEqual([2026, 3, 5, 0, 0])
    expect(parts(decoded!.to)).toEqual([2026, 3, 7, 23, 59])
  })

  it("applies a typed custom range as local days", async () => {
    const range: FilterParam = {
      key: "Date",
      type: "date-range",
      presets: [],
      persistent: true,
      label: () => "Date",
      encode: (v) => ({ date: encodeDateRangeValue(v) }),
      decode: ({ date }) => decodeDateRangeValue(date),
    }
    render(<FilterParamsBar params={[range]} />)
    fireEvent.click(screen.getByRole("button", { name: /Date/ }))
    fireEvent.change(await screen.findByLabelText("From date"), { target: { value: "2026-03-05" } })
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-03-07" } })
    fireEvent.click(screen.getByRole("button", { name: "Apply range" }))

    await waitFor(() => {
      const raw = new URLSearchParams(window.location.search).get("date")
      const [from, to] = raw!.split("..").map((s) => new Date(s))
      expect([from.getDate(), from.getHours()]).toEqual([5, 0])
      expect([to.getDate(), to.getHours()]).toEqual([7, 23])
    })
  })

  it("encodes and decodes date range presets", () => {
    const presets: DateRangePreset[] = [
      {
        label: "Last 7 Days",
        range: () => ({
          from: new Date("2026-01-01T00:00:00.000Z"),
          to: new Date("2026-01-08T00:00:00.000Z"),
        }),
      },
    ]
    const encoded = encodeDateRangeValue({
      kind: "preset",
      preset: presets[0],
      ...presets[0].range(),
    })
    expect(encoded).toBe("preset:Last 7 Days")
    const decoded = decodeDateRangeValue(encoded, presets)
    expect(decoded?.kind).toBe("preset")
  })
})

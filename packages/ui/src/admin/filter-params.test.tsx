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

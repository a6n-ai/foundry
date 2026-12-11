// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import {
  MultiSelectContent,
  MultiSelectRow,
  MultiSelectRoot,
  MultiSelectTrigger,
} from "./multi-select"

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

afterEach(cleanup)

describe("MultiSelect", () => {
  it("toggles items, supports Only/Select All, and navigates with arrow keys", async () => {
    const items = [
      { id: "design", name: "Design System" },
      { id: "components", name: "Components" },
    ]

    function Demo() {
      const [selected, setSelected] = useState<Set<string>>(new Set(["design", "components"]))
      return (
        <MultiSelectRoot>
          <MultiSelectTrigger>{`${selected.size} selected`}</MultiSelectTrigger>
          <MultiSelectContent>
            {items.map((item) => (
              <MultiSelectRow
                key={item.id}
                name={item.name}
                checked={selected.has(item.id)}
                onChange={() => {
                  const next = new Set(selected)
                  if (next.has(item.id)) next.delete(item.id)
                  else next.add(item.id)
                  setSelected(next)
                }}
                onSelectOnly={() => setSelected(new Set([item.id]))}
                onSelectAll={() => setSelected(new Set(items.map((i) => i.id)))}
                selectedCount={selected.size}
                totalCount={items.length}
              />
            ))}
          </MultiSelectContent>
        </MultiSelectRoot>
      )
    }

    render(<Demo />)
    fireEvent.click(screen.getByRole("button", { name: "2 selected" }))

    const designBox = await screen.findByRole("checkbox", { name: "Select Design System" })
    const compBox = screen.getByRole("checkbox", { name: "Select Components" })

    designBox.focus()
    fireEvent.keyDown(designBox, { key: "ArrowDown" })
    expect(compBox).toHaveFocus()

    fireEvent.keyDown(compBox, { key: "ArrowRight" })
    const onlyBtn = screen.getByRole("button", { name: "Select only Components" })
    expect(onlyBtn).toHaveFocus()

    fireEvent.click(onlyBtn)
    expect(screen.getByRole("button", { name: "1 selected" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Select All" })).toBeInTheDocument()
  })
})

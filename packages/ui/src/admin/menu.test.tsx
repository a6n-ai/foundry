// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import {
  Menu,
  MenuButton,
  MenuContainer,
  MenuDivider,
  MenuItem,
  MenuItemLocked,
  MenuLink,
  MenuSection,
} from "./menu"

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

describe("admin Menu", () => {
  it("opens from MenuButton, renders sections, links, locked and error items", () => {
    const onDelete = vi.fn()
    render(
      <MenuContainer position="left-start">
        <MenuButton showChevron variant="secondary">
          Actions
        </MenuButton>
        <Menu width={200}>
          <MenuSection title="Section">
            <MenuLink href="/docs">Docs</MenuLink>
          </MenuSection>
          <MenuItemLocked>Locked</MenuItemLocked>
          <MenuDivider />
          <MenuItem type="error" onClick={onDelete}>
            Delete
          </MenuItem>
        </Menu>
      </MenuContainer>
    )
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    const menu = screen.getByRole("menu")
    expect(menu).toHaveStyle({ width: "200px" })
    expect(screen.getByRole("menuitem", { name: "Docs" })).toHaveAttribute("href", "/docs")
    expect(screen.getByRole("menuitem", { name: "Locked" })).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })
})

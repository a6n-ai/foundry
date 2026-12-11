// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "./context-menu"

afterEach(cleanup)

describe("ContextMenu", () => {
  it("opens on right click, activates enabled items, respects disabled items, and closes on Escape", () => {
    const onSelect = vi.fn()
    const onDisabled = vi.fn()

    render(
      <ContextMenu>
        <ContextMenuTrigger>
          <div>Right click here</div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem value="copy" onClick={onSelect}>
            Copy URL
          </ContextMenuItem>
          <ContextMenuItem disabled value="delete" onClick={onDisabled}>
            Delete Item
          </ContextMenuItem>
          <ContextMenuItem href="/docs">Open Docs</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    )

    fireEvent.contextMenu(screen.getByText("Right click here"), { clientX: 40, clientY: 60 })
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Delete Item" })).toBeDisabled()
    expect(screen.getByRole("menuitem", { name: "Open Docs" })).toHaveAttribute("href", "/docs")

    fireEvent.click(screen.getByRole("menuitem", { name: "Delete Item" }))
    expect(onDisabled).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("menuitem", { name: "Copy URL" }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()

    fireEvent.keyDown(screen.getByText("Right click here").parentElement!, { key: "F10", shiftKey: true })
    expect(screen.getByRole("menu")).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
})

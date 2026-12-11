// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "./context-menu"

afterEach(cleanup)

function open(onOpenChange?: (open: boolean) => void) {
  render(
    <ContextMenu onOpenChange={onOpenChange}>
      <ContextMenuTrigger>Right click here</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Copy URL</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
  const trigger = screen.getByText("Right click here")
  fireEvent.contextMenu(trigger)
  return trigger
}

describe("ContextMenu", () => {
  it("closes on Tab and leaves focus on the trigger so Tab carries on from there", () => {
    const trigger = open()
    const notCancelled = fireEvent.keyDown(screen.getByRole("menuitem"), { key: "Tab" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    expect(notCancelled).toBe(true)
  })

  it("returns focus to the trigger after choosing a non-link item", () => {
    const trigger = open()
    fireEvent.click(screen.getByRole("menuitem"))
    expect(trigger).toHaveFocus()
  })

  it("closes once on Escape and keeps the key from a dialog underneath", () => {
    const onOpenChange = vi.fn()
    const dialog = vi.fn()
    open(onOpenChange)
    document.addEventListener("keydown", dialog)
    fireEvent.keyDown(screen.getByRole("menuitem"), { key: "Escape" })
    document.removeEventListener("keydown", dialog)
    expect(onOpenChange.mock.calls.filter(([next]) => next === false)).toHaveLength(1)
    expect(dialog).not.toHaveBeenCalled()
  })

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

  it("keeps focus on the same item when the parent re-renders", () => {
    const menu = () => (
      <ContextMenu onOpenChange={() => {}}>
        <ContextMenuTrigger>Right click here</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>Copy URL</ContextMenuItem>
          <ContextMenuItem>Open Docs</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    )
    const { rerender } = render(menu())
    fireEvent.contextMenu(screen.getByText("Right click here"))
    screen.getByRole("menuitem", { name: "Open Docs" }).focus()
    rerender(menu())
    expect(screen.getByRole("menuitem", { name: "Open Docs" })).toHaveFocus()
  })
})

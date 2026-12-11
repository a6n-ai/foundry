// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ContextCardTrigger } from "./context-card"

afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

describe("ContextCardTrigger", () => {
  it("opens on hover after delay, opens on focus, and closes on Escape", () => {
    vi.useFakeTimers()
    render(
      <ContextCardTrigger
        side="bottom"
        align="start"
        content="Deployment metadata"
        render={<a href="https://example.com" />}
      >
        View deployment
      </ContextCardTrigger>
    )

    const link = screen.getByRole("link", { name: "View deployment" })
    expect(screen.queryByText("Deployment metadata")).toBeNull()

    fireEvent.mouseEnter(link)
    act(() => {
      vi.advanceTimersByTime(150)
    })
    const card = screen.getByRole("region")
    expect(card).toHaveTextContent("Deployment metadata")
    expect(card).toHaveAttribute("data-side", "bottom")
    expect(card).toHaveAttribute("data-align", "start")

    fireEvent.keyDown(link, { key: "Escape" })
    expect(screen.queryByText("Deployment metadata")).toBeNull()

    fireEvent.mouseEnter(link)
    act(() => {
      vi.advanceTimersByTime(150)
    })
    fireEvent.keyDown(document.body, { key: "Escape" })
    expect(screen.queryByRole("region")).toBeNull()
  })

  it("keeps the default trigger focusable and stays closed after Escape from the card", () => {
    render(
      <ContextCardTrigger content={<a href="https://example.com">Open logs</a>}>Build</ContextCardTrigger>
    )
    const trigger = screen.getByText("Build")
    expect(trigger).toHaveAttribute("tabindex", "0")

    act(() => trigger.focus())
    const link = screen.getByRole("link", { name: "Open logs" })
    act(() => link.focus())
    fireEvent.keyDown(link, { key: "Escape" })

    expect(trigger).toHaveFocus()
    expect(screen.queryByRole("region")).toBeNull()
  })
})

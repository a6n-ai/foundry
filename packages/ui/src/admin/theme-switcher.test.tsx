// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ThemeSwitcher } from "./theme-switcher"

afterEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove("dark")
  document.documentElement.removeAttribute("data-theme")
  cleanup()
})

describe("ThemeSwitcher", () => {
  it("switches between light, system, and dark themes and updates document dark class", () => {
    const onChange = vi.fn()
    render(<ThemeSwitcher onChange={onChange} />)

    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }))
    expect(onChange).toHaveBeenLastCalledWith("light")
    expect(document.documentElement).not.toHaveClass("dark")

    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }))
    expect(onChange).toHaveBeenLastCalledWith("dark")
    expect(document.documentElement).toHaveClass("dark")
  })

  it("leaves the boot script's theme alone on mount and shows it as selected", () => {
    document.documentElement.classList.add("dark")
    render(<ThemeSwitcher />)
    expect(document.documentElement).toHaveClass("dark")
    expect(document.documentElement).not.toHaveAttribute("data-theme")
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toHaveAttribute("aria-pressed", "true")
  })

  it("disables all options when disabled is true", () => {
    const onChange = vi.fn()
    render(<ThemeSwitcher small disabled onChange={onChange} />)
    // ui-sdk marks group-disabled items with aria-disabled, not the native `disabled` attribute.
    for (const option of screen.getAllByRole("button")) {
      expect(option).toHaveAttribute("aria-disabled", "true")
    }
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }))
    expect(onChange).not.toHaveBeenCalled()
    expect(document.documentElement).not.toHaveClass("dark")
  })
})

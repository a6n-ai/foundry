// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AuthCard, AuthField } from "./auth-card"
import { resolveTheme, themeBootScript } from "./theme"

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.classList.remove("dark")
})

describe("AuthCard", () => {
  it("heads the page with the brand and the title, and names fields it labels only by placeholder", () => {
    render(
      <AuthCard brand={<span>Acme</span>} title="Sign in to Acme" footer="Access is by invite.">
        <AuthField label="Email" name="email" />
      </AuthCard>,
    )
    expect(screen.getByRole("banner")).toHaveTextContent("Acme")
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sign in to Acme")
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("placeholder", "Email")
    expect(screen.getByText("Access is by invite.")).toBeInTheDocument()
  })
})

describe("theme", () => {
  const boot = () => {
    new Function(themeBootScript("acme-theme"))()
    return document.documentElement.classList.contains("dark")
  }

  it("is dark until someone chooses otherwise", () => {
    window.matchMedia = () => ({ matches: false }) as MediaQueryList
    expect(boot()).toBe(true)
    localStorage.setItem("acme-theme", "light")
    expect(boot()).toBe(false)
    localStorage.setItem("acme-theme", "system")
    expect(boot()).toBe(false)
  })

  it("follows the device only when asked to", () => {
    expect(resolveTheme("system", true)).toBe("dark")
    expect(resolveTheme("light", true)).toBe("light")
  })
})

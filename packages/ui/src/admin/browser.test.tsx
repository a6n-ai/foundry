// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Browser } from "./browser"

afterEach(cleanup)

describe("Browser", () => {
  it("renders decorative aria-hidden chrome around content and truncates long URLs", () => {
    const longUrl = "https://www.vercel.com/docs/deployments/preview-environments/very-long-nested-path-name"
    const { container } = render(
      <Browser address={longUrl}>
        <img src="/shot.png" alt="Deployment preview dashboard" />
      </Browser>
    )

    expect(screen.getByAltText("Deployment preview dashboard")).toBeInTheDocument()
    const chrome = container.querySelector("[aria-hidden='true']")
    expect(chrome).toBeInTheDocument()
    expect(chrome?.querySelector("button")).toBeNull()
    expect(screen.getByText(/https:\/\/www\.vercel\.com/)).toHaveTextContent("…")
  })
})

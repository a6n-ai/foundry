// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { StatusDot } from "./status-dot"

afterEach(cleanup)

describe("StatusDot", () => {
  it("composes accessible state messages and renders sentence-cased labels", () => {
    render(
      <>
        <StatusDot state="BUILDING" titlePrefix="vercel-site production" />
        <StatusDot label state="READY" />
      </>
    )
    expect(screen.getByRole("status", { name: "vercel-site production is building" })).toHaveAttribute(
      "title",
      "vercel-site production is building"
    )
    const ready = screen.getByRole("status", { name: "This deployment is ready" })
    expect(ready).toHaveTextContent("Ready")
  })
})

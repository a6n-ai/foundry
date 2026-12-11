// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Phone } from "./phone"

afterEach(cleanup)

describe("Phone", () => {
  it("renders decorative chrome with address bar while keeping inner content accessible", () => {
    const { container } = render(
      <Phone address="https://vercel.com">
        <img src="/mobile.png" alt="Vercel dashboard on mobile" />
      </Phone>
    )

    expect(screen.getByAltText("Vercel dashboard on mobile")).toBeInTheDocument()
    expect(screen.getByText("https://vercel.com")).toBeInTheDocument()
    expect(container.querySelector("[aria-hidden='true']")).toBeInTheDocument()
  })
})

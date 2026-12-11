// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Skeleton } from "./skeleton"

afterEach(cleanup)

describe("admin Skeleton", () => {
  it("renders sized pill skeleton and toggles child visibility with show/fixed size", () => {
    const { container } = render(
      <>
        <Skeleton pill width={48} boxHeight={24} />
        <Skeleton show={false}>
          <span>Ready</span>
        </Skeleton>
        <Skeleton height={40} width={120}>
          <span>Loaded</span>
        </Skeleton>
        <Skeleton>
          <span>Hidden</span>
        </Skeleton>
      </>
    )
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons).toHaveLength(2)
    expect(skeletons[0]).toHaveClass("rounded-full")
    expect(skeletons[0]).toHaveStyle({ width: "48px", height: "24px" })
    expect(screen.getByText("Ready")).toBeVisible()
    expect(screen.getByText("Loaded")).toBeVisible()
    expect(screen.getByText("Hidden").parentElement).toHaveClass("invisible")
  })
})

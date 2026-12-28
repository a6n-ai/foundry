// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Panel } from "./panel"
import { StatCards } from "./stat-cards"

afterEach(cleanup)

// The card radius token is 6px in admin; a fixed step would ignore it.
describe("admin card corners", () => {
  it.each([
    ["titled Panel", <Panel title="Plan">x</Panel>, "section"],
    ["plain Panel", <Panel>x</Panel>, '[data-slot="card-content"]'],
    ["StatCards", <StatCards items={[{ label: "Status", value: "Active" }]} />, '[data-slot="stat-cards"]'],
  ])("%s follows the card radius", (_, piece, selector) => {
    const box = render(piece).container.querySelector(selector)
    expect(box?.className).toContain("rounded-(--ui-radius-card)")
  })
})

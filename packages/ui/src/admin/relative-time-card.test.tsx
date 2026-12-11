// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { formatRelativeTime, RelativeTimeCard } from "./relative-time-card"

afterEach(cleanup)

describe("RelativeTimeCard", () => {
  it("renders relative time and reveals UTC and Local times on focus", () => {
    const twoMinutesAgo = Date.now() - 2 * 60 * 1000
    render(<RelativeTimeCard date={twoMinutesAgo} />)

    const time = screen.getByText("2m ago")
    expect(time.tagName).toBe("TIME")
    fireEvent.focus(time)

    const card = screen.getByRole("region")
    expect(card).toHaveTextContent("UTC")
    expect(card).toHaveTextContent("Local")
  })

  it("formats relative durations accurately", () => {
    const now = new Date("2026-06-01T12:00:00.000Z")
    expect(formatRelativeTime(new Date("2026-06-01T11:59:30.000Z"), now)).toBe("Just now")
    expect(formatRelativeTime(new Date("2026-06-01T09:00:00.000Z"), now)).toBe("3h ago")
    expect(formatRelativeTime(new Date("2026-05-31T10:00:00.000Z"), now)).toBe("Yesterday")
    expect(formatRelativeTime(new Date("2026-05-01T10:00:00.000Z"), now)).toContain("2026")
  })
})
